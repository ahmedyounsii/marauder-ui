import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import {
  editMask,
  fillMask,
  isMaskComplete,
  MaskChars,
  maskEntry,
  maskGuide,
  maskText,
  parseMask,
} from './masks';

// Text field with a fixed format: a date, a plate, a card number... See masks.ts for the mask.
// The value is the text with its separators, or without them with [unmask]. It stays '' until the
// mask is complete. Works with [(ngModel)] / forms, with a "mask" error while it is not complete,
// or with [(value)].
// An incomplete field turns red when the user leaves it, not while typing.
@Component({
  selector: 'm-input-mask',
  template: `
    @if (icon()) {
      <i [class]="icon()" aria-hidden="true"></i>
    }
    <input
      #field
      type="text"
      autocapitalize="off"
      spellcheck="false"
      [class.with-icon]="icon()"
      [placeholder]="placeholder() || guide()"
      [disabled]="isDisabled()"
      [readOnly]="readonly()"
      [required]="required()"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.autocomplete]="autocomplete() || null"
      [attr.inputmode]="inputmode()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-describedby]="describedBy() || null"
      [attr.aria-invalid]="isInvalid() || null"
      (input)="onInput($event)"
      (focus)="onFocus()"
      (click)="placeCaret()"
      (blur)="onBlur()"
    />
  `,
  styleUrls: ['../../shared/base.scss', './input-mask.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputMaskComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => InputMaskComponent),
      multi: true,
    },
  ],
  host: {
    '[class.fluid]': 'fluid()',
    '[class.invalid]': 'isInvalid()',
  },
})
export class InputMaskComponent implements ControlValueAccessor, Validator {
  readonly value = model('');
  // e.g. "99/99/9999". 9: digit, a: letter, A: upper case letter, *: letter or digit,
  // ?: the rest is optional, \: the next character as it is
  readonly mask = input.required<string>();
  // Value without the separators: "31122026" instead of "31/12/2026"
  readonly unmask = input(false, { transform: booleanAttribute });
  // Shown in the empty slots
  readonly slotChar = input('_');
  // Instead of the empty mask
  readonly placeholder = input('');
  // Icon classes shown at the start of the field, e.g. "mi mi-calendar-1"
  readonly icon = input('');
  // Id of the field, for a <label for>
  readonly inputId = input('');
  readonly name = input('');
  readonly autocomplete = input('');
  readonly ariaLabel = input('');
  // Id of a help or error text about the field
  readonly describedBy = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private readonly parts = computed(() => parseMask(this.mask()));
  private readonly chars = signal<MaskChars>([]);
  private readonly focused = signal(false);
  // Left before the end of the mask
  private readonly unfinished = signal(false);
  private readonly empty = computed(() => !this.chars().some((char) => char));
  private readonly complete = computed(() => isMaskComplete(this.parts(), this.chars()));

  protected readonly guide = computed(() => maskGuide(this.parts(), [], this.slotChar()));
  protected readonly text = computed(() => {
    if (!this.focused() && this.empty()) return '';
    if (!this.focused() && this.complete()) return maskText(this.parts(), this.chars());
    return maskGuide(this.parts(), this.chars(), this.slotChar());
  });
  protected readonly isInvalid = computed(
    () => this.invalid() || (this.unfinished() && !this.empty() && !this.complete()),
  );
  // Number keyboard on phones when there are only digits to type
  protected readonly inputmode = computed(() =>
    this.parts().every((part) => 'literal' in part || part.slot === '9') ? 'numeric' : null,
  );

  // Value and mask the characters come from
  private loaded: { value: string; mask: string } | null = null;

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    // Not a [value] binding: writing the text the field already has moves the caret to its end
    afterRenderEffect(() => {
      const text = this.text();
      const field = this.field().nativeElement;
      if (field.value !== text) field.value = text;
    });
    // Value set from outside with [(value)], or another mask
    effect(() => {
      const value = this.value();
      const mask = this.mask();
      untracked(() => {
        if (this.loaded?.value === value && this.loaded.mask === mask) return;
        this.load(value);
        this.onValidatorChange();
      });
    });
  }

  focus() {
    this.field().nativeElement.focus();
  }

  private load(value: string) {
    this.loaded = { value, mask: this.mask() };
    this.chars.set(fillMask(this.parts(), value));
    this.unfinished.set(false);
  }

  protected onInput(event: Event) {
    const field = event.target as HTMLInputElement;
    const { chars, caret } = editMask(
      this.parts(),
      { chars: this.chars(), text: this.text() },
      { text: field.value, caret: field.selectionStart ?? field.value.length },
      (event as InputEvent).inputType === 'deleteContentForward',
    );
    this.chars.set(chars);
    // Now, and not at the next render: the text can be the same as before (refused character)
    field.value = this.text();
    if (this.focused()) field.setSelectionRange(caret, caret);

    const value = !this.complete()
      ? ''
      : this.unmask()
        ? chars.join('')
        : maskText(this.parts(), chars);
    this.loaded = { value, mask: this.mask() };
    this.value.set(value);
    // Also when the value is still '': the "mask" error comes and goes with the first character
    this.onChange(value);
  }

  protected onFocus() {
    if (this.readonly()) return;
    this.focused.set(true);
    this.field().nativeElement.value = this.text();
    // After the browser placed its own caret
    requestAnimationFrame(() => this.placeCaret());
  }

  // A click after the typed characters goes back to the slot to fill
  protected placeCaret() {
    const field = this.field().nativeElement;
    if (!this.focused()) return;
    const entry = maskEntry(this.parts(), this.chars());
    const collapsed = field.selectionStart === field.selectionEnd;
    if (this.empty() || (collapsed && (field.selectionStart ?? 0) > entry)) {
      field.setSelectionRange(entry, entry);
    }
  }

  protected onBlur() {
    this.focused.set(false);
    this.unfinished.set(!this.empty() && !this.complete());
    this.onTouched();
  }

  validate(): ValidationErrors | null {
    return this.empty() || this.complete() ? null : { mask: true };
  }

  registerOnValidatorChange(fn: () => void) {
    this.onValidatorChange = fn;
  }

  writeValue(value: string | null) {
    this.value.set(value ?? '');
    this.load(value ?? '');
  }

  registerOnChange(fn: (value: string) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}
