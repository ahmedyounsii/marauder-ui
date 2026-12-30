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

// Text field on several lines, working with [(ngModel)] / forms, or alone with [(value)].
// The border turns red when the form control is invalid and was edited, or with [invalid].
@Component({
  selector: 'm-textarea',
  template: `
    <textarea
      #field
      [rows]="rows()"
      [value]="value()"
      [placeholder]="placeholder()"
      [disabled]="isDisabled()"
      [readOnly]="readonly()"
      [required]="required()"
      [attr.id]="inputId() || null"
      [attr.name]="name() || null"
      [attr.maxlength]="maxlength()"
      [attr.aria-label]="ariaLabel() || null"
      [attr.aria-describedby]="describedBy() || null"
      [attr.aria-invalid]="invalid() || null"
      (input)="onInput($event)"
      (blur)="onTouched()"
    ></textarea>
  `,
  styleUrls: ['../../shared/base.scss', './textarea.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TextareaComponent),
      multi: true,
    },
  ],
  host: {
    '[class.fluid]': 'fluid()',
    '[class.autoresize]': 'autoresize()',
    '[class.invalid]': 'invalid()',
  },
})
export class TextareaComponent implements ControlValueAccessor {
  readonly value = model('');
  readonly placeholder = input('');
  readonly rows = input(3);
  // Grows with its content instead of being resized by hand (keeps its rows in the browsers
  // without field-sizing)
  readonly autoresize = input(false, { transform: booleanAttribute });
  // Id of the field, for a <label for>
  readonly inputId = input('');
  readonly name = input('');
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

  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');
  // Disabled by the form
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};

  focus() {
    this.field().nativeElement.focus();
  }

  protected onInput(event: Event) {
    const value = (event.target as HTMLTextAreaElement).value;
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
