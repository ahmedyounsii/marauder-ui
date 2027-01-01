import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ButtonComponent } from '../button/button.component';
import {
  type FileUploader,
  type FileUploadHeaders,
  sendFile,
  uploadTo,
} from './file-upload-request';

let nextId = 0;

export type FileRejection = { file: File; reason: 'type' | 'size' | 'count'; message: string };

// pending: not asked yet. waiting: behind the [maxParallel] ones being sent
export type FileUploadStatus = 'pending' | 'waiting' | 'uploading' | 'done' | 'error' | 'canceled';

// progress: 0 to 100
export type FileUploadState = { status: FileUploadStatus; progress: number };

export type FileUploaded = { file: File; response: unknown };
// error: a FileUploadError for [url], or what the [uploader] threw
export type FileUploadFailure = { file: File; error: unknown };

const PENDING: FileUploadState = { status: 'pending', progress: 0 };

// "photo.jpg" against accept=".png,image/*,application/pdf"
export function acceptsFile(file: File, accept: string): boolean {
  const rules = accept
    .split(',')
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
  if (!rules.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

// Files to pick with the button or to drop on the zone, working with [(ngModel)] / forms or
// [(files)]: the value is a File[]. [accept], [maxFileSize] (bytes) and [maxFiles] turn files
// away, with a message and (rejected).
// With [url] or [uploader], it sends them too: on its button, at once with [autoUpload], or with
// upload(). Each file has its progress, and can be canceled or sent again. Without them, sending the
// files is the app's job, on (filesChange).
// [preview] shows a thumbnail of the pictures.
@Component({
  selector: 'm-file-upload',
  imports: [UiTranslatePipe, ButtonComponent],
  templateUrl: './file-upload.component.html',
  styleUrls: ['../../shared/base.scss', './file-upload.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FileUploadComponent),
      multi: true,
    },
  ],
  host: {
    '[class.disabled]': 'isDisabled()',
  },
})
export class FileUploadComponent implements ControlValueAccessor {
  readonly files = model<File[]>([]);
  readonly multiple = input(false, { transform: booleanAttribute });
  // As the native attribute: ".pdf,image/*"
  readonly accept = input('');
  // Bytes; 0: any size
  readonly maxFileSize = input(0, { transform: numberAttribute });
  // 0: as many as wanted (with [multiple])
  readonly maxFiles = input(0, { transform: numberAttribute });
  readonly preview = input(false, { transform: booleanAttribute });
  // Text of the button; "Choose files" in the current language by default
  readonly chooseLabel = input('');
  // Line under the button, e.g. "PNG or JPG, 5 MB at most"
  readonly hint = input('');
  readonly inputId = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  // Where to send each file, in a form (multipart/form-data) with the field [fieldName]
  readonly url = input('');
  readonly method = input<'POST' | 'PUT' | 'PATCH'>('POST');
  readonly fieldName = input('file');
  // e.g. { Authorization: 'Bearer ...' }, or a function of the file
  readonly headers = input<FileUploadHeaders>({});
  // Cookies, for another domain
  readonly withCredentials = input(false, { transform: booleanAttribute });
  // Sends a file in the way of the app, instead of [url]: with HttpClient and its interceptors, to a
  // storage... Gives a Promise, or an Observable
  readonly uploader = input<FileUploader | null>(null);
  // As soon as the files are picked
  readonly autoUpload = input(false, { transform: booleanAttribute });
  // Files sent at the same time
  readonly maxParallel = input(3, { transform: numberAttribute });
  readonly uploaded = output<FileUploaded>();
  readonly uploadFailed = output<FileUploadFailure>();
  // Files turned away, with the reason
  readonly rejected = output<FileRejection[]>();

  private readonly language = inject(LanguageService);
  private readonly fileInput = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly dragging = signal(false);
  protected readonly errors = signal<string[]>([]);
  // Read by screen readers after a pick or a drop
  protected readonly announcement = signal('');
  protected readonly hintId = `m-file-upload-hint-${nextId++}`;
  private readonly injector = inject(Injector);
  private destroyed = false;

  // Thumbnails of the pictures, freed when they go
  private readonly urls = new Map<File, string>();
  private onChange: (files: File[]) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.urls.forEach((url) => URL.revokeObjectURL(url));
      this.destroyed = true;
      this.requests.forEach((request) => request.abort());
    });
    // Also the ones that the app takes out
    effect(() => {
      const files = new Set(this.files());
      untracked(() => {
        const gone = [...this.states().keys()].filter((file) => !files.has(file));
        if (!gone.length) return;
        this.states.update((states) => new Map([...states].filter(([file]) => files.has(file))));
        for (const file of gone) this.requests.get(file)?.abort();
      });
    });
  }

  // ---- Upload

  private readonly states = signal<ReadonlyMap<File, FileUploadState>>(new Map());
  // The ones being sent
  private readonly requests = new Map<File, AbortController>();
  protected readonly canUpload = computed(() => !!this.url() || !!this.uploader());
  protected readonly hasPending = computed(() =>
    this.files().some((file) => this.stateOf(file).status === 'pending'),
  );

  stateOf(file: File): FileUploadState {
    return this.states().get(file) ?? PENDING;
  }

  private setState(file: File, state: Partial<FileUploadState>) {
    if (!this.files().includes(file)) return;
    this.states.update((states) => new Map(states).set(file, { ...this.stateOf(file), ...state }));
  }

  // Sends the files that are not sent yet
  upload() {
    if (!this.canUpload()) return;
    for (const file of this.files()) {
      if (this.stateOf(file).status === 'pending') this.setState(file, { status: 'waiting' });
    }
    this.sendNext();
  }

  // Sends a file again, after an error or a cancel
  retry(file: File) {
    if (!['error', 'canceled'].includes(this.stateOf(file).status)) return;
    this.setState(file, { status: 'waiting', progress: 0 });
    this.sendNext();
  }

  cancel(file: File) {
    if (!['waiting', 'uploading'].includes(this.stateOf(file).status)) return;
    this.setState(file, { status: 'canceled', progress: 0 });
    this.requests.get(file)?.abort();
  }

  private sendNext() {
    for (const file of this.files()) {
      if (this.requests.size >= Math.max(1, this.maxParallel())) return;
      if (this.stateOf(file).status === 'waiting' && !this.requests.has(file)) this.send(file);
    }
  }

  private async send(file: File) {
    const request = new AbortController();
    this.requests.set(file, request);
    this.setState(file, { status: 'uploading', progress: 0 });
    const uploader =
      this.uploader() ??
      uploadTo({
        url: this.url(),
        method: this.method(),
        fieldName: this.fieldName(),
        headers: this.headers(),
        withCredentials: this.withCredentials(),
      });
    const progress = (percent: number) => {
      if (!request.signal.aborted) {
        this.setState(file, { progress: Math.min(100, Math.max(0, Math.round(percent))) });
      }
    };
    try {
      const response = await sendFile(uploader, file, { signal: request.signal, progress });
      if (!request.signal.aborted) {
        this.setState(file, { status: 'done', progress: 100 });
        this.announcement.set(this.language.t('fileUpload.uploaded', { name: file.name }));
        this.uploaded.emit({ file, response });
      }
    } catch (error) {
      if (!request.signal.aborted) {
        this.setState(file, { status: 'error' });
        this.announcement.set(this.language.t('fileUpload.uploadFailed', { name: file.name }));
        this.uploadFailed.emit({ file, error });
      }
    } finally {
      this.requests.delete(file);
      if (!this.destroyed) this.sendNext();
    }
  }

  // The button that was pressed goes away: the focus goes to the one that takes its place
  protected focusAfter(event: Event) {
    const row = (event.currentTarget as HTMLElement).closest('li');
    afterNextRender(() => row?.querySelector<HTMLElement>('.action, .remove')?.focus(), {
      injector: this.injector,
    });
  }

  protected open() {
    if (!this.isDisabled()) this.fileInput().nativeElement.click();
  }

  protected onPicked(event: Event) {
    const input = event.target as HTMLInputElement;
    this.add([...(input.files ?? [])]);
    // The same file can be picked again after a removal
    input.value = '';
  }

  protected onDragOver(event: DragEvent) {
    if (this.isDisabled()) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    this.dragging.set(true);
  }

  protected onDragLeave(event: DragEvent) {
    const zone = event.currentTarget as HTMLElement;
    if (!zone.contains(event.relatedTarget as Node | null)) this.dragging.set(false);
  }

  protected onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragging.set(false);
    if (this.isDisabled()) return;
    this.add([...(event.dataTransfer?.files ?? [])]);
  }

  private add(picked: File[]) {
    if (!picked.length) return;
    const t = (key: string, params: Record<string, unknown>) => this.language.t(key, params);
    const rejections: FileRejection[] = [];
    const accepted: File[] = [];
    for (const file of picked) {
      if (!acceptsFile(file, this.accept())) {
        rejections.push({ file, reason: 'type', message: t('fileUpload.wrongType', { name: file.name }) });
      } else if (this.maxFileSize() && file.size > this.maxFileSize()) {
        const size = this.formatSize(this.maxFileSize());
        rejections.push({ file, reason: 'size', message: t('fileUpload.tooLarge', { name: file.name, size }) });
      } else {
        accepted.push(file);
      }
    }

    let files = this.multiple() ? [...this.files(), ...accepted] : accepted.slice(-1);
    const max = this.multiple() ? this.maxFiles() : 1;
    if (max && files.length > max) {
      for (const file of files.slice(max)) {
        rejections.push({ file, reason: 'count', message: t('fileUpload.tooMany', { max }) });
      }
      files = files.slice(0, max);
    }

    // One "at most N files" is enough
    const messages = [...new Set(rejections.map((rejection) => rejection.message))];
    this.errors.set(messages);
    if (rejections.length) this.rejected.emit(rejections);
    const added = files.filter((file) => !this.files().includes(file)).length;
    if (added) this.announcement.set(t('fileUpload.added', { count: added }));
    this.emit(files);
    if (this.autoUpload()) this.upload();
  }

  protected remove(index: number, event: Event) {
    const files = this.files().filter((_, i) => i !== index);
    this.emit(files);
    this.errors.set([]);
    // The focus goes to the next remove button, or the choose button when the list is empty
    const list = (event.currentTarget as HTMLElement).closest('ul');
    const host = list?.parentElement;
    afterNextRender(
      () => {
        const buttons = host?.querySelectorAll<HTMLElement>('.remove');
        const next = buttons?.[Math.min(index, buttons.length - 1)];
        (next ?? host?.querySelector<HTMLElement>('.choose'))?.focus();
      },
      { injector: this.injector },
    );
  }

  private emit(files: File[]) {
    for (const [file, url] of this.urls) {
      if (!files.includes(file)) {
        URL.revokeObjectURL(url);
        this.urls.delete(file);
      }
    }
    this.files.set(files);
    this.onChange(files);
    this.onTouched();
  }

  protected isImage(file: File) {
    return file.type.startsWith('image/');
  }

  protected urlOf(file: File): string {
    let url = this.urls.get(file);
    if (!url) {
      url = URL.createObjectURL(file);
      this.urls.set(file, url);
    }
    return url;
  }

  // "1.5 MB", "320 kB", in the current language
  protected formatSize(bytes: number): string {
    const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'];
    let size = bytes;
    let unit = 0;
    while (size >= 1000 && unit < units.length - 1) {
      size /= 1000;
      unit++;
    }
    return new Intl.NumberFormat(this.language.current(), {
      style: 'unit',
      unit: units[unit],
      unitDisplay: 'short',
      maximumFractionDigits: unit < 2 ? 0 : 1,
    }).format(size);
  }

  writeValue(files: File[] | null) {
    this.files.set(files ?? []);
  }

  registerOnChange(fn: (files: File[]) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}
