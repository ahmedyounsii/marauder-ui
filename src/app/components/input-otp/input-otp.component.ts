import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import {
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { LanguageService } from '../../services/language.service';
import { focusByArrow } from '../../shared/a11y/keyboard';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

export type OtpCharacters = 'digits' | 'alphanumeric';

const REFUSED: Record<OtpCharacters, RegExp> = {
  digits: /[^0-9]/g,
  alphanumeric: /[^a-z0-9]/gi,
};

// One-time code, one character per cell, working with [(ngModel)] / forms, or alone with [(value)].
// The value stays empty until every cell is filled: the form control has a "mask" error meanwhile.
// A pasted code, or the one a phone suggests from a text message, fills all the cells.
// Keyboard: Backspace clears the cell, then the one before; arrows, Home and End move between cells.
@Component({
  selector: 'm-input-otp',
  imports: [UiTranslatePipe],
  template: `
    @for (cell of cells(); track $index) {
      <input
        #cell
        autocapitalize="off"
        spellcheck="false"
        [class.dot]="masked() && cell"
        [type]="masked() ? 'password' : 'text'"
        [value]="cell"
        [disabled]="isDisabled()"
        [readOnly]="readonly()"
        [required]="required()"
        [attr.id]="$first ? inputId() || null : null"
        [attr.autocomplete]="$first ? 'one-time-code' : 'off'"
        [attr.inputmode]="characters() === 'digits' ? 'numeric' : 'text'"
        [attr.aria-label]="'otp.character' | mTranslate: { index: $index + 1, total: $count }"
        [attr.aria-describedby]="$first ? describedBy() || null : null"
        [attr.aria-invalid]="isInvalid() || null"
        (input)="onInput($event, $index)"
        (keydown)="onKeydown($event, $index)"
        (paste)="onPaste($event, $index)"
        (focus)="select($event)"
        (click)="select($event)"
      />
    }
  `,
  styleUrls: ['../../shared/base.scss', './input-otp.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputOtpComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => InputOtpComponent),
      multi: true,
    },
  ],
  host: {
    role: 'group',
    '[attr.aria-label]': 'groupLabel()',
    '[class.fluid]': 'fluid()',
    '[class.masked]': 'masked()',
    '[class.invalid]': 'isInvalid()',
    '(focusout)': 'onFocusout($event)',
  },
})
export class InputOtpComponent implements ControlValueAccessor, Validator {
  readonly value = model('');
  // Number of cells
  readonly length = input(6, { transform: numberAttribute });
  // What can be typed. The other characters are left out of a pasted code: "123-456" gives "123456"
  readonly characters = input<OtpCharacters>('digits');
  // Shows dots instead of the characters, e.g. for a PIN
  readonly masked = input(false, { transform: booleanAttribute });
  // Id of the first cell, for a <label for>
  readonly inputId = input('');
  // Name of the group of cells, "Verification code" in the current language by default
  readonly ariaLabel = input('');
  // Id of a help or error text about the field
  readonly describedBy = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  // Stretches the cells to the available width
  readonly fluid = input(false, { transform: booleanAttribute });
  // Sent with the code when the last missing character is typed, e.g. to check it at once
  readonly completed = output<string>();

  private readonly language = inject(LanguageService);
  protected readonly groupLabel = computed(() => this.ariaLabel() || this.language.t('otp.label'));

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fields = viewChildren<ElementRef<HTMLInputElement>>('cell');
  // Disabled by the form
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private readonly chars = signal<readonly string[]>([]);
  // One character per cell, '' in the empty ones
  protected readonly cells = computed(() =>
    Array.from({ length: Math.max(1, this.length() || 1) }, (_, i) => this.chars()[i] ?? ''),
  );
  private readonly empty = computed(() => !this.cells().some((char) => char));
  private readonly complete = computed(() => this.cells().every((char) => char));
  // Left before the last cell was filled
  private readonly unfinished = signal(false);
  protected readonly isInvalid = computed(
    () => this.invalid() || (this.unfinished() && !this.empty() && !this.complete()),
  );

  // Value and settings the characters come from
  private loaded: { value: string; length: number; characters: OtpCharacters } | null = null;

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    // Value set from outside with [(value)], or other settings
    effect(() => {
      const value = this.value();
      const length = this.length();
      const characters = this.characters();
      untracked(() => {
        const { loaded } = this;
        if (
          loaded?.value === value &&
          loaded.length === length &&
          loaded.characters === characters
        ) {
          return;
        }
        this.load(value);
        this.onValidatorChange();
      });
    });
  }

  // Focuses the first empty cell, or the last one
  focus() {
    const index = this.cells().indexOf('');
    this.focusCell(index === -1 ? this.cells().length - 1 : index);
  }

  protected select(event: Event) {
    (event.target as HTMLInputElement).select();
  }

  protected onInput(event: Event, index: number) {
    const field = event.target as HTMLInputElement;
    const old = this.cells()[index];
    let text = this.clean(field.value);
    // Typed next to the character of the cell: replaces it
    if (old && text.length === 2) text = text[0] === old ? text[1] : text[0];
    if (text) this.fill(text, index);
    else if (!field.value) this.update(index, '');
    // Refused character. Not left to the binding: the cell has not changed for it
    else field.value = old;
  }

  protected onPaste(event: ClipboardEvent, index: number) {
    event.preventDefault();
    if (this.readonly()) return;
    const text = this.clean(event.clipboardData?.getData('text') ?? '');
    if (text) this.fill(text, index);
  }

  protected onKeydown(event: KeyboardEvent, index: number) {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (this.readonly()) return;
      const target = this.cells()[index] ? index : Math.max(0, index - 1);
      this.update(target, '');
      this.focusCell(target);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    focusByArrow(
      event,
      this.fields().map(({ nativeElement }) => nativeElement),
      'horizontal',
    );
  }

  protected onFocusout(event: FocusEvent) {
    if (this.host.nativeElement.contains(event.relatedTarget as Node | null)) return;
    this.unfinished.set(!this.empty() && !this.complete());
    this.onTouched();
  }

  private clean(text: string): string {
    return text.replace(REFUSED[this.characters()], '');
  }

  // Puts the text in the cells from this one, or from the first one when it is a whole code
  private fill(text: string, index: number) {
    const cells = [...this.cells()];
    const start = text.length >= cells.length ? 0 : index;
    const typed = [...text].slice(0, cells.length - start);
    cells.splice(start, typed.length, ...typed);
    this.commit(cells);
    this.focusCell(Math.min(start + typed.length, cells.length - 1));
  }

  private update(index: number, char: string) {
    this.commit(this.cells().map((old, i) => (i === index ? char : old)));
  }

  private commit(cells: string[]) {
    const before = this.value();
    this.chars.set(cells);
    this.unfinished.set(false);
    // Now, and not at the next render: a cell can hold more than its character (suggested code)
    this.fields().forEach(({ nativeElement }, i) => {
      if (nativeElement.value !== cells[i]) nativeElement.value = cells[i];
    });

    const value = this.complete() ? cells.join('') : '';
    this.remember(value);
    this.value.set(value);
    // Also when the value is still '': the "mask" error comes and goes with the first character
    this.onChange(value);
    if (value && value !== before) this.completed.emit(value);
  }

  private load(value: string) {
    this.remember(value);
    this.chars.set([...this.clean(value)]);
    this.unfinished.set(false);
  }

  private remember(value: string) {
    this.loaded = { value, length: this.length(), characters: this.characters() };
  }

  private focusCell(index: number) {
    const field = this.fields()[index]?.nativeElement;
    field?.focus();
    // Already focused: no focus event to select it
    field?.select();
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
