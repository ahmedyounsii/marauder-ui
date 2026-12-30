import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

let nextId = 0;

export type FileRejection = { file: File; reason: 'type' | 'size' | 'count'; message: string };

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
// away, with a message and (rejected). Sending the files is the app's job, on (filesChange).
// [preview] shows a thumbnail of the pictures.
@Component({
  selector: 'm-file-upload',
  imports: [UiTranslatePipe],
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

  // Thumbnails of the pictures, freed when they go
  private readonly urls = new Map<File, string>();
  private onChange: (files: File[]) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    inject(DestroyRef).onDestroy(() => this.urls.forEach((url) => URL.revokeObjectURL(url)));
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
