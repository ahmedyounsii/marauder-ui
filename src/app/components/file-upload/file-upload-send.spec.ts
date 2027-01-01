import { Component, signal, viewChild } from '@angular/core';
import { Observable, of } from 'rxjs';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import type { FileUploadContext, FileUploader } from './file-upload-request';
import { type FileUploaded, FileUploadComponent, type FileUploadFailure } from './file-upload.component';

type Call = FileUploadContext & {
  file: File;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
};

@Component({
  imports: [FileUploadComponent],
  template: `
    <m-file-upload
      multiple
      [(files)]="files"
      [url]="url()"
      [uploader]="uploader()"
      [autoUpload]="auto()"
      [maxParallel]="2"
      (uploaded)="uploaded.push($event)"
      (uploadFailed)="failed.push($event)"
    />
  `,
})
class HostComponent {
  readonly component = viewChild.required(FileUploadComponent);
  readonly files = signal<File[]>([]);
  readonly url = signal('');
  readonly auto = signal(false);
  readonly calls: Call[] = [];
  readonly uploader = signal<FileUploader | null>(
    (file, context) =>
      new Promise((resolve, reject) => this.calls.push({ ...context, file, resolve, reject })),
  );
  readonly uploaded: FileUploaded[] = [];
  readonly failed: FileUploadFailure[] = [];
}

const file = (name: string) => new File(['hello'], name);
const statuses = () => findAll('.file').map((row) => row.dataset['status']);

describe('FileUploadComponent: sending', () => {
  it('sends the files with their progress, a few at a time', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.files.set([file('a.txt'), file('b.txt'), file('c.txt')]);
    await expect.poll(statuses).toEqual(['pending', 'pending', 'pending']);
    await userEvent.click(find('.send button'));
    await expect.poll(statuses).toEqual(['uploading', 'uploading', 'waiting']);
    host.calls[0].progress(41.6);
    await expect.poll(() => find('[role=progressbar]').getAttribute('aria-valuenow')).toBe('42');
    await expect.poll(accessibilityProblems).toEqual([]);
    host.calls[0].resolve({ id: 7 });
    await expect.poll(statuses).toEqual(['done', 'uploading', 'uploading']);
    expect(host.uploaded.map(({ file, response }) => [file.name, response])).toEqual([
      ['a.txt', { id: 7 }],
    ]);
    expect(findAll('.send').length).toBe(0);
  });

  it('sends again after an error', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.files.set([file('a.txt')]);
    await expect.poll(() => statuses().length).toBe(1);
    host.component().upload();
    await expect.poll(() => host.calls.length).toBe(1);
    host.calls[0].reject(new Error('no'));
    await expect.poll(statuses).toEqual(['error']);
    expect(host.failed.length).toBe(1);
    await userEvent.click(find('[aria-label="Retry the upload of a.txt"]'));
    await expect.poll(() => host.calls.length).toBe(2);
    host.calls[1].resolve(null);
    await expect.poll(statuses).toEqual(['done']);
  });

  it('cancels a file, and goes on with the next one', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.files.set([file('a.txt'), file('b.txt'), file('c.txt')]);
    await expect.poll(() => statuses().length).toBe(3);
    host.component().upload();
    await expect.poll(() => host.calls.length).toBe(2);
    await expect.poll(() => findAll('.action').length).toBe(3);
    await userEvent.click(find('[aria-label="Cancel the upload of a.txt"]'));
    await expect.poll(statuses).toEqual(['canceled', 'uploading', 'uploading']);
    expect(host.calls[0].signal.aborted).toBe(true);
    expect(host.failed).toEqual([]);
  });

  it('stops the files that are taken out', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.files.set([file('a.txt')]);
    await expect.poll(() => statuses().length).toBe(1);
    host.component().upload();
    await expect.poll(() => host.calls.length).toBe(1);
    host.files.set([]);
    await expect.poll(() => host.calls[0].signal.aborted).toBe(true);
    expect(host.failed).toEqual([]);
  });

  it('reads the events of HttpClient', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.uploader.set(() => of({ type: 1, loaded: 1, total: 2 }, { type: 4, body: 'ok' }));
    host.files.set([file('a.txt')]);
    await expect.poll(() => statuses().length).toBe(1);
    host.component().upload();
    await expect.poll(() => host.uploaded[0]?.response).toBe('ok');
  });

  it('unsubscribes on a cancel', async () => {
    const { componentInstance: host } = await render(HostComponent);
    let stopped = false;
    host.uploader.set(() => new Observable(() => () => (stopped = true)));
    host.files.set([file('a.txt')]);
    await expect.poll(statuses).toEqual(['pending']);
    host.component().upload();
    host.component().cancel(host.files()[0]);
    await expect.poll(() => stopped).toBe(true);
  });

  it('posts to an url, and fails when the server says no', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.uploader.set(null);
    host.url.set('/nothing-here-to-post-to');
    const open = vi.spyOn(XMLHttpRequest.prototype, 'open');
    const send = vi.spyOn(XMLHttpRequest.prototype, 'send').mockImplementation(function (
      this: XMLHttpRequest,
    ) {
      Object.defineProperty(this, 'status', { value: 413 });
      Object.defineProperty(this, 'responseText', { value: 'too big' });
      this.dispatchEvent(new ProgressEvent('load'));
    });
    host.files.set([file('a.txt')]);
    await expect.poll(statuses).toEqual(['pending']);
    host.component().upload();
    await expect.poll(() => host.failed.length).toBe(1);
    expect(open).toHaveBeenCalledWith('POST', '/nothing-here-to-post-to');
    expect((send.mock.calls[0][0] as FormData).get('file')).toBeInstanceOf(File);
    expect(host.failed[0].error).toMatchObject({ status: 413, response: 'too big' });
    open.mockRestore();
    send.mockRestore();
  });
});
