import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

export type PasswordStrength = 'weak' | 'medium' | 'strong';

// Strong: 8+ characters with lower case, upper case and a digit; medium: 6+ with two of them
const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const MEDIUM = /^(?:(?=.*[a-z])(?=.*[A-Z])|(?=.*[a-z])(?=.*\d)|(?=.*[A-Z])(?=.*\d)).{6,}$/;

export const passwordStrength = (value: string): PasswordStrength =>
  STRONG.test(value) ? 'strong' : MEDIUM.test(value) ? 'medium' : 'weak';

let nextId = 0;

// Password field working with forms / [(ngModel)]: an eye button shows the text ([toggleMask]),
// a strength meter under the field while typing ([feedback], for new passwords)
@Component({
    selector: 'm-password',
    imports: [UiTranslatePipe],
    templateUrl: './password.component.html',
    styleUrls: ['../../shared/base.scss', './password.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
      {
        provide: NG_VALUE_ACCESSOR,
        useExisting: forwardRef(() => PasswordComponent),
        multi: true,
      },
    ],
    host: {
      '[class.fluid]': 'fluid()',
    }
})
export class PasswordComponent implements ControlValueAccessor {
  // Id of the input, for a <label for>
  readonly inputId = input<string>();
  readonly autocomplete = input('current-password');
  readonly placeholder = input('');
  readonly feedback = input(false, { transform: booleanAttribute });
  readonly toggleMask = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });

  readonly value = signal('');
  readonly visible = signal(false);
  readonly strength = computed(() => passwordStrength(this.value()));
  // The meter describes the field, with or without an inputId
  protected readonly strengthId = `m-password-strength-${nextId++}`;

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  onInput(event: Event) {
    this.value.set((event.target as HTMLInputElement).value);
    this.onChange(this.value());
  }

  blur() {
    this.onTouched();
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
