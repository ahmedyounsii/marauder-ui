import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { LanguageService } from '../../services/language.service';
import { countryOptions } from '../country/countries';
import { CountryComponent } from '../country/country.component';
import { SelectComponent } from '../select/select.component';

// Dropdown to pick a country, with a search and a × button emptying it. The value is its ISO code in small letters ("tn").
// Works with [(ngModel)] / forms or [(value)]. The countries and their flags are only loaded
// while scrolling
@Component({
  selector: 'm-country-select',
  imports: [FormsModule, UiTranslatePipe, CountryComponent, SelectComponent],
  template: `
    <m-select
      lazy
      optionLabel="name"
      optionValue="code"
      [filter]="true"
      [fluid]="true"
      [options]="countries()"
      [placeholder]="placeholder() || ('country.placeholder' | mTranslate)"
      [ariaLabel]="ariaLabel() || (inputId() ? '' : ('country.label' | mTranslate))"
      [inputId]="inputId()"
      [showClear]="true"
      [disabled]="isDisabled()"
      [ngModel]="selected()"
      (ngModelChange)="pick($event)"
      (focusout)="onTouched()"
    >
      <ng-template #item let-country><m-country [code]="country.code" /></ng-template>
      <ng-template #selectedItem let-country><m-country [code]="country.code" /></ng-template>
    </m-select>
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-country-select overrides them */
    :where(:host) {
      --m-country-select-width: 280px;
    }

    :host {
      display: inline-block;
      width: var(--m-country-select-width);
      max-width: 100%;
      vertical-align: middle;
    }

    :host(.fluid) {
      display: block;
      width: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CountrySelectComponent),
      multi: true,
    },
  ],
  host: { '[class.fluid]': 'fluid()' },
})
export class CountrySelectComponent implements ControlValueAccessor {
  readonly value = model<string | null>(null);
  // Only these countries, e.g. ['tn', 'dz', 'ma']. Empty: all of them
  readonly codes = input<readonly string[]>([]);
  readonly placeholder = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });
  // Id of the field, for a <label for>
  readonly inputId = input<string>();
  readonly ariaLabel = input('');

  private readonly language = inject(LanguageService);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly selected = computed(() => this.value()?.toLowerCase() ?? null);
  // Sorted by name, in the current language
  protected readonly countries = computed(() => {
    const codes = this.codes().map((code) => code.toLowerCase());
    const countries = countryOptions(this.language.current());
    return codes.length ? countries.filter(({ code }) => codes.includes(code)) : countries;
  });

  private onChange: (value: string | null) => void = () => {};
  protected onTouched: () => void = () => {};

  protected pick(code: string | null) {
    this.value.set(code);
    this.onChange(code);
  }

  writeValue(value: string | null) {
    this.value.set(value ?? null);
  }

  registerOnChange(fn: (value: string | null) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}
