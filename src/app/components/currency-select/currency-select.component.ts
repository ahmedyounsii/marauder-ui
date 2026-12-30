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
import { currencyOptions } from '../currency/currencies';
import { CurrencyComponent } from '../currency/currency.component';
import { SelectComponent } from '../select/select.component';

// Dropdown to pick a currency, with a × button emptying it and a search by name or code ("dinar",
// "TND"). The value is its ISO code in capitals ("TND"). Works with [(ngModel)] / forms or
// [(value)]. The currencies and their icons are only loaded while scrolling
@Component({
  selector: 'm-currency-select',
  imports: [FormsModule, UiTranslatePipe, CurrencyComponent, SelectComponent],
  template: `
    <m-select
      lazy
      optionLabel="label"
      optionValue="code"
      [filter]="true"
      [fluid]="true"
      [options]="currencies()"
      [placeholder]="placeholder() || ('currency.placeholder' | mTranslate)"
      [ariaLabel]="ariaLabel() || (inputId() ? '' : ('currency.label' | mTranslate))"
      [inputId]="inputId()"
      [showClear]="true"
      [disabled]="isDisabled()"
      [ngModel]="selected()"
      (ngModelChange)="pick($event)"
      (focusout)="onTouched()"
    >
      <ng-template #item let-currency><m-currency [code]="currency.code" showCode /></ng-template>
      <ng-template #selectedItem let-currency><m-currency [code]="currency.code" showCode /></ng-template>
    </m-select>
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-currency-select overrides them */
    :where(:host) {
      --m-currency-select-width: 280px;
    }

    :host {
      display: inline-block;
      width: var(--m-currency-select-width);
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
      useExisting: forwardRef(() => CurrencySelectComponent),
      multi: true,
    },
  ],
  host: { '[class.fluid]': 'fluid()' },
})
export class CurrencySelectComponent implements ControlValueAccessor {
  readonly value = model<string | null>(null);
  // Only these currencies, e.g. ['TND', 'EUR']. Empty: all of them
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
  protected readonly selected = computed(() => this.value()?.toUpperCase() ?? null);
  // Sorted by name, in the current language
  protected readonly currencies = computed(() => {
    const codes = this.codes().map((code) => code.toUpperCase());
    const currencies = currencyOptions(this.language.current());
    return codes.length ? currencies.filter(({ code }) => codes.includes(code)) : currencies;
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
