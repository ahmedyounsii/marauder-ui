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
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ControlValueAccessor,
  FormsModule,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { LanguageService } from '../../services/language.service';
import { countryName } from '../country/countries';
import { CountryComponent } from '../country/country.component';
import { SelectComponent } from '../select/select.component';
import { cleanPhone, formatPhone, guidePhone, parsePhone, PHONE_COUNTRIES, PHONE_SLOT } from './phones';

// Phone number: a dropdown with the flag and dial code of every country, then the number, written
// with the mask of the country, whose empty slots show while typing (as in m-input-mask). Typing or pasting a number with its dial code (+216...) picks the
// country. The value is the international number without spaces: "+21620123456", or null.
// Works with [(ngModel)] / forms, with a "phone" error while the number is not complete, or with
// [(value)]. An incomplete number turns red when the user leaves the field
@Component({
  selector: 'm-phone-input',
  imports: [FormsModule, UiTranslatePipe, CountryComponent, SelectComponent],
  template: `
    <m-select
      lazy
      optionLabel="label"
      optionValue="code"
      [filter]="true"
      [showTick]="false"
      [options]="options()"
      [placeholder]="'country.label' | mTranslate"
      [ariaLabel]="('phone.dialCode' | mTranslate) + (selected() ? ' : ' + selected()!.label : '')"
      [disabled]="isDisabled()"
      [ngModel]="country() || null"
      [ngModelOptions]="{ standalone: true }"
      (ngModelChange)="pick($event)"
    >
      <ng-template #item let-option>
        <span class="option" [class.current]="option.code === selected()?.code">
          <m-country [code]="option.code" />
          <span class="dial">+{{ option.dial }}</span>
        </span>
      </ng-template>
      <ng-template #selectedItem let-option>
        <span class="selected">
          <m-country [code]="option.code" size="sm" flagOnly />
          +{{ option.dial }}
        </span>
      </ng-template>
    </m-select>
    <input
      #field
      type="tel"
      dir="ltr"
      autocomplete="tel"
      [placeholder]="placeholder() || example() || ('phone.placeholder' | mTranslate)"
      [disabled]="isDisabled()"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.aria-label]="ariaLabel() || (inputId() ? null : ('phone.label' | mTranslate))"
      [attr.aria-invalid]="isInvalid() || null"
      (input)="onInput($event)"
      (focus)="onFocus()"
      (click)="placeCaret()"
      (blur)="onBlur()"
    />
  `,
  styleUrls: ['../../shared/base.scss', './phone-input.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PhoneInputComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => PhoneInputComponent),
      multi: true,
    },
  ],
  host: {
    '[class.fluid]': 'fluid()',
    '[class.invalid]': 'isInvalid()',
    '[class.disabled]': 'isDisabled()',
  },
})
export class PhoneInputComponent implements ControlValueAccessor, Validator {
  readonly value = model<string | null>(null);
  // ISO code of the country, e.g. "tn" to start with it
  readonly country = model('');
  // Only these countries, e.g. ['tn', 'dz', 'ma']. Empty: all of them
  readonly codes = input<readonly string[]>([]);
  // Instead of an example of number in the country
  readonly placeholder = input('');
  // Id of the field, for a <label for>
  readonly inputId = input('');
  readonly name = input('');
  readonly ariaLabel = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });

  private readonly language = inject(LanguageService);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private readonly countries = computed(() => {
    const codes = this.codes().map((code) => code.toLowerCase());
    return codes.length
      ? PHONE_COUNTRIES.filter(({ code }) => codes.includes(code))
      : PHONE_COUNTRIES;
  });
  // Sorted by name. label: what the search looks into, the name and the dial code
  protected readonly options = computed(() => {
    const language = this.language.current();
    return this.countries()
      .map(({ code, dial }) => ({ code, dial, name: countryName(code, language) }))
      .sort((a, b) => a.name.localeCompare(b.name, language))
      .map((option) => ({ ...option, label: `${option.name} +${option.dial}` }));
  });
  protected readonly selected = computed(() =>
    this.options().find(({ code }) => code === this.country().toLowerCase()),
  );
  private readonly phone = computed(() =>
    PHONE_COUNTRIES.find(({ code }) => code === this.country().toLowerCase()),
  );

  // Digits after the dial code
  private readonly digits = signal('');
  // What is typed while there is no country, or a dial code that is not complete: "+21"
  private readonly draft = signal('');
  private readonly focused = signal(false);
  // Left before the end of the number
  private readonly unfinished = signal(false);
  protected readonly text = computed(() => {
    const phone = this.phone();
    if (this.draft() || !phone) return this.draft() || this.digits();
    return (this.focused() ? guidePhone : formatPhone)(this.digits(), phone);
  });
  protected readonly example = computed(() => {
    const phone = this.phone();
    return phone ? formatPhone(phone.example, phone) : '';
  });
  // The number has a country and enough digits. An empty field is not valid
  readonly valid = computed(
    () => !this.draft() && !!this.phone()?.lengths.includes(this.digits().length),
  );

  private readonly empty = computed(() => !this.draft() && !this.digits());
  protected readonly isInvalid = computed(
    () => this.invalid() || (this.unfinished() && !this.empty() && !this.valid()),
  );

  private lastValue: string | null = null;
  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    // Not a [value] binding, which would move the caret to the end at each key
    effect(() => {
      const field = this.field().nativeElement;
      if (field.value !== this.text()) field.value = this.text();
    });
    // [value] or [country] changed from outside
    effect(() => {
      const value = this.value();
      this.country();
      untracked(() => {
        if (value !== this.lastValue) this.read(value);
        else if (value !== this.international()) this.commit();
      });
    });
  }

  focus() {
    this.field().nativeElement.focus();
  }

  protected onFocus() {
    this.focused.set(true);
    const field = this.field().nativeElement;
    if (field.value !== this.text()) field.value = this.text();
    // After the browser placed its own caret
    requestAnimationFrame(() => this.placeCaret());
  }

  protected onBlur() {
    this.focused.set(false);
    this.unfinished.set(!this.empty() && !this.valid());
    this.onTouched();
  }

  // A click after the last digit goes back to the slot to fill
  protected placeCaret() {
    const field = this.field().nativeElement;
    const entry = field.value.indexOf(PHONE_SLOT);
    if (!this.focused() || entry < 0) return;
    const collapsed = field.selectionStart === field.selectionEnd;
    if (this.empty() || (collapsed && (field.selectionStart ?? 0) > entry)) {
      field.setSelectionRange(entry, entry);
    }
  }

  protected pick(code: string) {
    // Another country starts a new number
    if (code !== this.phone()?.code || this.draft()) {
      this.country.set(code);
      this.draft.set('');
      this.digits.set('');
      this.unfinished.set(false);
      this.commit();
    }
    // After the dropdown gave the focus back to its button
    setTimeout(() => this.focus());
  }

  protected onInput(event: Event) {
    const field = event.target as HTMLInputElement;
    const typed = field.value;
    let right = countDigits(typed.slice(field.selectionStart ?? typed.length));
    const phone = this.phone();
    const type = (event as InputEvent).inputType;
    const pasted = type !== 'insertText';

    if (/^\s*\+/.test(typed) || (pasted && /^\s*00/.test(typed))) {
      this.readInternational(typed);
    } else {
      let digits = typed.replace(/\D/g, '');
      // Erasing a space of the mask erases the digit next to it
      if (digits === this.digits() && typed.length === this.text().length - 1) {
        const caret = digits.length - right;
        if (type === 'deleteContentBackward' && caret > 0) {
          digits = digits.slice(0, caret - 1) + digits.slice(caret);
        } else if (type === 'deleteContentForward' && right > 0) {
          digits = digits.slice(0, caret) + digits.slice(caret + 1);
          right--;
        }
      } else if (
        phone &&
        !pasted &&
        right > 0 &&
        digits.length === this.digits().length + 1 &&
        digits.length > Math.max(...phone.lengths)
      ) {
        // The number is full: the typed digit replaces the next one
        const caret = digits.length - right;
        digits = digits.slice(0, caret) + digits.slice(caret + 1);
        right--;
      }
      this.draft.set('');
      this.digits.set(phone ? cleanPhone(digits, phone) : digits.slice(0, 15));
    }

    // The mask moves the characters: the caret stays before the same digits
    const text = this.text();
    field.value = text;
    const entry = text.indexOf(PHONE_SLOT);
    let caret = right === 0 && entry >= 0 ? entry : text.length;
    for (let left = right; left > 0 && caret > 0; caret--) {
      if (/\d/.test(text[caret - 1])) left--;
    }
    field.setSelectionRange(caret, caret);
    this.commit();
  }

  // "+216 20 123 456"
  private readInternational(text: string) {
    const parsed = parsePhone(text, this.countries(), this.country().toLowerCase());
    if (parsed) {
      this.country.set(parsed.country.code);
      this.digits.set(parsed.digits);
      this.draft.set('');
    } else {
      this.digits.set('');
      this.draft.set(`+${text.replace(/\D/g, '').slice(0, 15)}`);
    }
  }

  private read(value: string | null) {
    this.lastValue = value;
    this.draft.set('');
    this.digits.set('');
    this.unfinished.set(false);
    if (value) this.readInternational(value);
    this.onValidatorChange();
  }

  private international(): string | null {
    const phone = this.phone();
    if (this.draft()) return null;
    return phone && this.digits() ? `+${phone.dial}${this.digits()}` : null;
  }

  private commit() {
    const value = this.international();
    const changed = value !== this.lastValue;
    this.lastValue = value;
    if (changed) {
      this.value.set(value);
      this.onChange(value);
    } else {
      // "+21" and "+2" are both null, but not both an error
      this.onValidatorChange();
    }
  }

  // An empty field is valid: "required" is another validator
  validate(): ValidationErrors | null {
    return this.valid() || this.empty() ? null : { phone: true };
  }

  writeValue(value: string | null) {
    this.read(value || null);
    this.value.set(value || null);
  }

  registerOnChange(fn: (value: string | null) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void) {
    this.onValidatorChange = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}

function countDigits(text: string): number {
  return text.replace(/\D/g, '').length;
}
