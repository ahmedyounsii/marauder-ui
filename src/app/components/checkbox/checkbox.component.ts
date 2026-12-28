import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  forwardRef,
  inject,
  Input,
  Output,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

// Native checkbox with the app's look (the same box as the multi select's). Works with
// [(ngModel)] / forms, or standalone with [checked] and (checkedChange). A wrapping <label>
// toggles it. [indeterminate] shows a dash (e.g. "select all" when only some are ticked).
@Component({
    selector: 'm-checkbox',
    templateUrl: './checkbox.component.html',
    styleUrl: './checkbox.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
      {
        provide: NG_VALUE_ACCESSOR,
        useExisting: forwardRef(() => CheckboxComponent),
        multi: true,
      },
    ],
})
export class CheckboxComponent implements ControlValueAccessor {
  private cdr = inject(ChangeDetectorRef);

  @Input() checked = false;
  @Input() indeterminate = false;
  @Input() disabled = false;
  @Input() ariaLabel = '';
  @Input() inputId = '';
  @Output() checkedChange = new EventEmitter<boolean>();

  private onChange: (value: boolean) => void = () => {};
  private onTouched: () => void = () => {};

  toggle(event: Event) {
    this.checked = (event.target as HTMLInputElement).checked;
    this.onChange(this.checked);
    this.checkedChange.emit(this.checked);
  }

  blur() {
    this.onTouched();
  }

  writeValue(value: boolean | null) {
    this.checked = !!value;
    this.cdr.markForCheck();
  }

  registerOnChange(fn: (value: boolean) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.disabled = disabled;
    this.cdr.markForCheck();
  }
}
