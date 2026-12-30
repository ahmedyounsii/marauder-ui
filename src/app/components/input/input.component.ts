import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

// Numbers: m-input-number. Passwords: m-password
export type InputType = 'text' | 'email' | 'tel' | 'url' | 'search';

// Text field working with [(ngModel)] / forms, or alone with [(value)].
// The border turns red when the form control is invalid and was edited, or with [invalid].
@Component({
  selector: 'm-input',
  template: `
    @if (icon()) {
      <i [class]="icon()" aria-hidden="true"></i>
    }
    <input
      #field
      [class.with-icon]="icon()"
      [type]="type()"
      [value]="value()"
      [placeholder]="placeholder()"
      [disabled]="isDisabled()"
      [readOnly]="readonly()"
      [required]="required()"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.autocomplete]="autocomplete() || null"
      [attr.inputmode]="inputmode() || null"
      [attr.maxlength]="maxlength()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-describedby]="describedBy() || null"
      [attr.aria-invalid]="invalid() || null"
      (input)="onInput($event)"
      (blur)="onTouched()"
    />
  `,
  styleUrls: ['../../shared/base.scss', './input.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputComponent),
      multi: true,
    },
  ],
  host: {
    '[class.fluid]': 'fluid()',
    '[class.invalid]': 'invalid()',
  },
})
export class InputComponent implements ControlValueAccessor {
  readonly value = model('');
  readonly type = input<InputType>('text');
  readonly placeholder = input('');
  // Icon classes shown at the start of the field, e.g. "mi mi-mail"
  readonly icon = input('');
  // Id of the field, for a <label for>
  readonly inputId = input('');
  readonly name = input('');
  readonly autocomplete = input('');
  // Keyboard shown on phones, e.g. 'numeric'
  readonly inputmode = input('');
  readonly maxlength = input<number | string | null>(null);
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
  // Disabled by the form
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};

  focus() {
    this.field().nativeElement.focus();
  }

  protected onInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.value.set(value);
    this.onChange(value);
  }

  writeValue(value: string | null) {
    this.value.set(value ?? '');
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
