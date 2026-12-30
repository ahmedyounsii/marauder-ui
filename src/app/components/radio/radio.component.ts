import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

// Round button to pick one choice of a group: the radios with the same [name].
// With [(ngModel)] / forms, the group holds the [value] of the picked one:
// <m-radio name="size" value="m" [(ngModel)]="size" /> <m-radio name="size" value="l" [(ngModel)]="size" />
// Without: [checked] and (checkedChange)
@Component({
  selector: 'm-radio',
  template: `
    <input
      type="radio"
      [id]="inputId()"
      [name]="name()"
      [checked]="isChecked()"
      [disabled]="isDisabled()"
      [attr.aria-label]="ariaLabel() || null"
      (change)="pick()"
      (blur)="onTouched()"
    />
  `,
  styleUrls: ['../../shared/base.scss', './radio.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => RadioComponent),
      multi: true,
    },
  ],
})
export class RadioComponent implements ControlValueAccessor {
  // What the group is worth when this one is picked
  readonly value = input<unknown>(null);
  // The same for all the radios of a group
  readonly name = input('');
  readonly checked = model(false);
  readonly disabled = input(false, { transform: booleanAttribute });
  // Id of the input, for a <label for>
  readonly inputId = input('');
  readonly ariaLabel = input('');

  // Value of the group, in a form
  private readonly group = signal<{ value: unknown } | null>(null);
  private readonly formDisabled = signal(false);
  protected readonly isChecked = computed(() => {
    const group = this.group();
    return group ? group.value === this.value() : this.checked();
  });
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: unknown) => void = () => {};
  protected onTouched: () => void = () => {};

  protected pick() {
    if (this.group()) this.group.set({ value: this.value() });
    this.checked.set(true);
    this.onChange(this.value());
  }

  writeValue(value: unknown) {
    this.group.set({ value });
  }

  registerOnChange(fn: (value: unknown) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}
