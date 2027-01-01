import { isObservable, type Observable } from 'rxjs';

// signal: aborted by a cancel. progress: to call with a percentage, 0 to 100
export type FileUploadContext = { signal: AbortSignal; progress: (percent: number) => void };

// Sends a file. The result of the Promise, or the last value of the Observable, is the response.
// An Observable of HttpClient with { reportProgress: true, observe: 'events' } gives the progress too,
// and a cancel unsubscribes from it
export type FileUploader = (
  file: File,
  context: FileUploadContext,
) => Promise<unknown> | Observable<unknown>;

export type FileUploadHeaders = Record<string, string> | ((file: File) => Record<string, string>);

// The server said no (status), or can't be reached (status 0)
export class FileUploadError extends Error {
  constructor(
    readonly status: number,
    readonly response: unknown,
  ) {
    super(status ? `The server answered ${status}` : 'The server could not be reached');
    this.name = 'FileUploadError';
  }
}

type Target = {
  url: string;
  method: string;
  fieldName: string;
  headers: FileUploadHeaders;
  withCredentials: boolean;
};

const parse = (request: XMLHttpRequest): unknown => {
  const isJson = request.getResponseHeader('content-type')?.includes('json');
  if (!isJson) return request.responseText;
  try {
    return JSON.parse(request.responseText);
  } catch {
    return request.responseText;
  }
};

// With XMLHttpRequest: fetch doesn't tell the progress of what is sent
export function uploadTo({ url, method, fieldName, headers, withCredentials }: Target): FileUploader {
  return (file, { signal, progress }) =>
    new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open(method, url);
      request.withCredentials = withCredentials;
      const all = typeof headers === 'function' ? headers(file) : headers;
      for (const [name, value] of Object.entries(all)) request.setRequestHeader(name, value);
      request.upload.onprogress = ({ loaded, total, lengthComputable }) => {
        if (lengthComputable) progress((loaded / total) * 100);
      };
      request.onload = () => {
        const response = parse(request);
        if (request.status >= 200 && request.status < 300) resolve(response);
        else reject(new FileUploadError(request.status, response));
      };
      request.onerror = () => reject(new FileUploadError(0, null));
      request.onabort = () => reject(signal.reason);
      signal.addEventListener('abort', () => request.abort());
      const body = new FormData();
      body.append(fieldName, file, file.name);
      request.send(body);
    });
}

// Events of HttpClient, by number: @angular/common/http would come with every app otherwise
const UPLOAD_PROGRESS = 1;
const RESPONSE = 4;

export async function sendFile(
  uploader: FileUploader,
  file: File,
  context: FileUploadContext,
): Promise<unknown> {
  const sent = uploader(file, context);
  return new Promise((resolve, reject) => {
    // A cancel ends it, even when the uploader doesn't look at the signal
    context.signal.addEventListener('abort', () => reject(context.signal.reason));
    if (!isObservable(sent)) {
      sent.then(resolve, reject);
      return;
    }
    let response: unknown;
    const subscription = sent.subscribe({
      next: (value) => {
        const event = value as { type?: unknown; loaded?: number; total?: number; body?: unknown };
        if (event?.type === UPLOAD_PROGRESS && typeof event.loaded === 'number') {
          if (event.total) context.progress((event.loaded / event.total) * 100);
        } else if (event?.type === RESPONSE && 'body' in event) {
          response = event.body;
        } else if (typeof event?.type !== 'number') {
          response = value;
        }
      },
      error: reject,
      complete: () => resolve(response),
    });
    context.signal.addEventListener('abort', () => subscription.unsubscribe());
  });
}
