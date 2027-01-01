import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { searchable } from '../../shared/text/searchable';

// invalid: [accept] said no
export type ChipRejection = { text: string; reason: 'duplicate' | 'max' | 'invalid' };

// Several texts in a field: tags, emails, keywords. Works with [(ngModel)] / forms, or alone with
// [(value)]: the value is a string[].
// Enter or a separator adds what is typed, and so does leaving the field. A pasted list is split.
// Keyboard: Backspace in the empty field removes the last one, the left arrow goes to the chips,
// then the arrows move, and Delete or Backspace removes.
// Custom look of a chip: <ng-template #chip let-text>.
@Component({
  selector: 'm-input-chips',
  imports: [NgTemplateOutlet, UiTranslatePipe],
  templateUrl: './input-chips.component.html',
  styleUrls: ['../../shared/base.scss', './input-chips.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputChipsComponent),
      multi: true,
    },
  ],
  host: {
    '[class.fluid]': 'fluid()',
    '[class.disabled]': 'isDisabled()',
    '[class.invalid]': 'invalid()',
    '(click)': 'focusField($event)',
  },
})
export class InputChipsComponent implements ControlValueAccessor {
  readonly value = model<string[]>([]);
  // Characters that end a chip, besides Enter. A pasted text is also split on its lines
  readonly separators = input<readonly string[]>([',', ';']);
  // The same text twice, whatever the capitals and accents
  readonly allowDuplicates = input(false, { transform: booleanAttribute });
  // 0: as many as wanted
  readonly max = input(0, { transform: numberAttribute });
  // Says no to a text, e.g. one that is not an email. It stays in the field
  readonly accept = input<((text: string) => boolean) | null>(null);
  // What is typed becomes a chip when the field is left
  readonly addOnBlur = input(true, { transform: booleanAttribute });
  readonly placeholder = input('');
  readonly ariaLabel = input('');
  // Id of the field, for a <label for>
  readonly inputId = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });
  readonly rejected = output<ChipRejection>();

  protected readonly chipTpl = contentChild<TemplateRef<{ $implicit: string }>>('chip');
  private readonly language = inject(LanguageService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  // What is typed was turned away
  protected readonly refused = signal(false);
  // Read by the screen readers
  protected readonly announcement = signal('');

  private onChange: (value: string[]) => void = () => {};
  private onTouched: () => void = () => {};

  focus() {
    this.field().nativeElement.focus();
  }

  protected focusField(event: Event) {
    if (event.target === this.host.nativeElement && !this.isDisabled()) this.focus();
  }

  protected onInput() {
    this.refused.set(false);
    const field = this.field().nativeElement;
    const parts = this.split(field.value);
    if (parts.length < 2) return;
    // The last one is still being typed
    const rest = parts.pop()!;
    const left = this.add(parts);
    field.value = [...left, rest.trimStart()].filter(Boolean).join(' ');
  }

  protected onPaste(event: ClipboardEvent) {
    const text = event.clipboardData?.getData('text') ?? '';
    const parts = this.split(text.replace(/\r?\n/g, '\n'), ['\n']);
    if (parts.filter((part) => part.trim()).length < 2) return;
    event.preventDefault();
    this.field().nativeElement.value = this.add(parts).join(' ');
  }

  private split(text: string, more: string[] = []): string[] {
    return [...this.separators(), ...more].reduce(
      (parts, separator) => parts.flatMap((part) => part.split(separator)),
      [text],
    );
  }

  // Gives back the texts turned away
  private add(texts: string[]): string[] {
    const values = [...this.value()];
    const refused: string[] = [];
    const messages: string[] = [];
    const isThere = (text: string) =>
      values.some((value) => searchable(value) === searchable(text));
    for (const text of texts.map((part) => part.trim()).filter(Boolean)) {
      const name = text;
      if (!this.allowDuplicates() && isThere(text)) {
        messages.push(this.language.t('chips.duplicate', { name }));
        this.rejected.emit({ text, reason: 'duplicate' });
        refused.push(text);
      } else if (this.max() && values.length >= this.max()) {
        messages.push(this.language.t('chips.max', { max: this.max() }));
        this.rejected.emit({ text, reason: 'max' });
        refused.push(text);
      } else if (this.accept()?.(text) === false) {
        this.rejected.emit({ text, reason: 'invalid' });
        refused.push(text);
      } else {
        values.push(text);
        messages.push(this.language.t('chips.added', { name }));
      }
    }
    if (values.length > this.value().length) this.emit(values);
    this.refused.set(!!refused.length);
    this.announcement.set([...new Set(messages)].join('. '));
    return refused;
  }

  private addTyped() {
    const field = this.field().nativeElement;
    if (field.value.trim()) field.value = this.add([field.value]).join(' ');
  }

  protected onBlur() {
    if (this.addOnBlur()) this.addTyped();
    this.onTouched();
  }

  protected onKeydown(event: KeyboardEvent) {
    const field = this.field().nativeElement;
    const atStart = !field.selectionStart && !field.selectionEnd;
    if (event.key === 'Enter') {
      // Adds the chip, without sending the form around
      if (!field.value.trim() || event.isComposing) return;
      event.preventDefault();
      this.addTyped();
    } else if (event.key === 'Backspace' && !field.value && !event.repeat) {
      this.remove(this.value().length - 1);
    } else if (event.key === this.before() && atStart && this.value().length) {
      event.preventDefault();
      this.focusChip(this.value().length - 1);
    }
  }

  // The arrow that goes to the previous one: the right one in Arabic
  private before(): string {
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    return rtl ? 'ArrowRight' : 'ArrowLeft';
  }

  protected onChipKeydown(event: KeyboardEvent, index: number) {
    const last = this.value().length - 1;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      this.removeAt(index);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const next = index + (event.key === this.before() ? -1 : 1);
      if (next > last) this.focus();
      else this.focusChip(Math.max(0, next));
    } else if (event.key === 'Home') {
      this.focusChip(0);
    } else if (event.key === 'End') {
      this.focus();
    } else {
      return;
    }
    event.preventDefault();
  }

  private focusChip(index: number) {
    this.host.nativeElement.querySelectorAll<HTMLElement>('.remove')[index]?.focus();
  }

  // From the chip itself: the focus goes to the field, that is always there
  protected removeAt(index: number) {
    this.remove(index);
    this.focus();
  }

  private remove(index: number) {
    const name = this.value()[index];
    if (name === undefined || this.isDisabled()) return;
    this.refused.set(false);
    this.emit(this.value().filter((_, i) => i !== index));
    this.announcement.set(this.language.t('chips.removed', { name }));
  }

  private emit(value: string[]) {
    this.value.set(value);
    this.onChange(value);
  }

  writeValue(value: string[] | null) {
    this.value.set(value ?? []);
  }

  registerOnChange(fn: (value: string[]) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}
