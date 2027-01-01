import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { AutocompleteComponent } from '../autocomplete/autocomplete.component';
import { ButtonComponent } from '../button/button.component';
import { CheckboxComponent } from '../checkbox/checkbox.component';
import { ColorPickerComponent } from '../color-picker/color-picker.component';
import { CountrySelectComponent } from '../country-select/country-select.component';
import { CurrencySelectComponent } from '../currency-select/currency-select.component';
import { DatepickerComponent } from '../datepicker/datepicker.component';
import { FileUploadComponent } from '../file-upload/file-upload.component';
import { InputMaskComponent } from '../input-mask/input-mask.component';
import { InputNumberComponent } from '../input-number/input-number.component';
import { InputOtpComponent } from '../input-otp/input-otp.component';
import { InputComponent } from '../input/input.component';
import { KnobComponent } from '../knob/knob.component';
import { PasswordComponent } from '../password/password.component';
import { PhoneInputComponent } from '../phone-input/phone-input.component';
import { RadioComponent } from '../radio/radio.component';
import { RatingStarsComponent } from '../rating-stars/rating-stars.component';
import { SelectComponent } from '../select/select.component';
import { SelectButtonComponent, SelectButtonOption } from '../selectbutton/selectbutton.component';
import { SliderComponent } from '../slider/slider.component';
import { TextareaComponent } from '../textarea/textarea.component';
import { TimepickerComponent } from '../timepicker/timepicker.component';
import { ToggleSwitchComponent } from '../toggleswitch/toggleswitch.component';
import {
  checkFormCondition,
  DynamicFormValue,
  FormCondition,
  isEmptyFormValue,
} from './form-conditions';
import { FormComponentDirective } from './form-component.directive';
import { DynamicFormField, FormOptions } from './form-fields';

type Controls = Record<string, FormControl<unknown>>;

// A visible field, with its conditions worked out
type FieldView = {
  field: DynamicFormField;
  id: string;
  required: boolean;
  disabled: boolean;
  options: SelectButtonOption<unknown>[];
  // Of a 'component' field
  inputs: Record<string, unknown>;
};

// Fields that don't turn red by themselves
const NO_INVALID_LOOK: ReadonlySet<DynamicFormField['type']> = new Set([
  'country',
  'currency',
  'file',
  'checkbox',
  'switch',
  'radio',
  'selectbutton',
  'slider',
  'knob',
  'rating',
  'component',
] as const);

let nextId = 0;

// What a field is worth when nothing is given
function defaultOf(field: DynamicFormField): unknown {
  if (field.defaultValue !== undefined) return field.defaultValue;
  switch (field.type) {
    case 'checkbox':
    case 'switch':
      return false;
    case 'slider':
    case 'knob':
      return field.min ?? 0;
    case 'rating':
      return 0;
    case 'file':
      return [];
    case 'select':
      return field.multiple ? [] : null;
    case 'text':
    case 'email':
    case 'tel':
    case 'url':
    case 'search':
    case 'textarea':
    case 'password':
    case 'mask':
    case 'otp':
      return '';
    default:
      return null;
  }
}

function isMissing(field: DynamicFormField, value: unknown): boolean {
  if (field.type === 'checkbox' || field.type === 'switch') return !value;
  if (field.type === 'rating') return !value;
  return isEmptyFormValue(value);
}

function sameValues(a: DynamicFormValue, b: DynamicFormValue): boolean {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length && keys.every((key) => key in b && a[key] === b[key])
  );
}

// Form built from a list of [fields]: their type, label, rules, and the conditions that show them,
// make them required or disable them, on the other fields or on [data] (what the app knows).
// <m-dynamic-form [fields]="fields" [data]="{ user }" [(value)]="order" (formSubmit)="save($event)" />
// [(value)] and (formSubmit) hold the visible fields, and the keys given that are no field (an id...).
// A Save button ends the form; <div formActions> replaces it.
@Component({
  selector: 'm-dynamic-form',
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    UiTranslatePipe,
    AutocompleteComponent,
    ButtonComponent,
    CheckboxComponent,
    ColorPickerComponent,
    CountrySelectComponent,
    CurrencySelectComponent,
    DatepickerComponent,
    FileUploadComponent,
    FormComponentDirective,
    InputComponent,
    InputMaskComponent,
    InputNumberComponent,
    InputOtpComponent,
    KnobComponent,
    PasswordComponent,
    PhoneInputComponent,
    RadioComponent,
    RatingStarsComponent,
    SelectButtonComponent,
    SelectComponent,
    SliderComponent,
    TextareaComponent,
    TimepickerComponent,
    ToggleSwitchComponent,
  ],
  templateUrl: './dynamic-form.component.html',
  styleUrls: ['../../shared/base.scss', './dynamic-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DynamicFormComponent {
  readonly fields = input.required<readonly DynamicFormField[]>();
  readonly value = model<DynamicFormValue>({});
  // Read by the conditions: { data: 'user.role', equals: 'admin' }
  readonly data = input<DynamicFormValue>({});
  // Columns on wide screens, one on phones
  readonly columns = input(1, { transform: numberAttribute });
  // 'horizontal': one field per row, its label on the left ([columns] and span are not used).
  // On phones the label goes back above its field
  readonly layout = input<'vertical' | 'horizontal'>('vertical');
  // Label of the button, "Save" in the current language by default
  readonly submitLabel = input('');
  // Spinner in the button, and no submit meanwhile
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input('');
  // Only the fields: no button, and the labels are only read by the screen readers. E.g. in a table
  readonly compact = input(false, { transform: booleanAttribute });
  // An empty required field only turns red: its message is left to the screen readers. The other
  // errors keep theirs
  readonly hideRequiredError = input(false, { transform: booleanAttribute });
  // Sent when every visible field is valid; if not, the errors show and the first one gets the focus
  readonly formSubmit = output<DynamicFormValue>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  // To know where the form is, e.g. in which cell of a table
  readonly element = this.host.nativeElement;
  private readonly language = inject(LanguageService);
  private readonly id = `m-dynamic-form-${nextId++}`;

  // One control per field, hidden ones included. New [fields] keep what is typed
  protected readonly form = linkedSignal<readonly DynamicFormField[], FormGroup<Controls>>({
    source: this.fields,
    computation: (fields, previous) => {
      const controls: Controls = {};
      for (const field of fields) {
        const old = previous?.value.controls[field.name];
        const control = new FormControl<unknown>(old ? old.value : this.startOf(field));
        control.addValidators(() => this.validate(field, control.value));
        if (old?.touched) control.markAsTouched();
        if (old?.dirty) control.markAsDirty();
        controls[field.name] = control;
      }
      return new FormGroup(controls);
    },
  });

  // Values of all the fields, hidden ones included
  private readonly raw = linkedSignal<DynamicFormValue>(() => this.form().getRawValue());

  // Values of the visible fields. A condition sees a hidden field as empty, so hiding a field also
  // hides the ones that depend on it: worked out again until nothing changes
  private readonly shown = computed<DynamicFormValue>(() => {
    const fields = this.fields();
    const raw = this.raw();
    let shown = raw;
    for (let i = 0; i <= fields.length; i++) {
      const next: DynamicFormValue = {};
      for (const { name, visible } of fields) {
        if (this.check(visible, true, shown)) next[name] = raw[name];
      }
      if (sameValues(next, shown)) break;
      shown = next;
    }
    return shown;
  });

  protected readonly views = computed<FieldView[]>(() => {
    const shown = this.shown();
    return this.fields()
      .filter((field) => field.name in shown)
      .map((field) => ({
        field,
        id: `${this.id}-${field.name}`,
        required: this.check(field.required, false, shown),
        disabled: this.disabled() || this.check(field.disabled, false, shown),
        options: 'options' in field ? this.optionsOf(field.options, shown) : [],
        inputs: field.type === 'component' ? this.inputsOf(field.inputs, shown) : {},
      }));
  });

  // The controls have no signals to follow: changes with their state, so that the errors do too
  private readonly state = signal(0);
  // Last value taken from, or given to, [(value)]
  private synced?: DynamicFormValue;
  // Value that reset() goes back to
  private initial: DynamicFormValue = {};

  constructor() {
    effect((onCleanup) => {
      const { controls } = this.form();
      const subscriptions = Object.entries(controls).flatMap(([name, control]) => [
        control.valueChanges.subscribe((value) => this.onEdit(name, value)),
        control.events.subscribe(() => this.state.update((n) => n + 1)),
      ]);
      onCleanup(() => subscriptions.forEach((subscription) => subscription.unsubscribe()));
    });

    // [value] set by the app
    effect(() => {
      const value = this.value();
      untracked(() => {
        if (value === this.synced) return;
        this.synced = value;
        this.initial = value;
        this.load();
      });
    });

    // Conditions
    effect(() => {
      this.views();
      this.data();
      untracked(() => this.refresh());
    });

    // Default values, and fields shown or hidden by [data]: after the render, as the app's own
    // template may already have read its value
    afterRenderEffect(() => {
      this.shown();
      untracked(() => this.publish());
    });
  }

  // Sends the form, as its button does
  submit() {
    if (this.loading() || this.disabled() || !this.checkFields()) return;
    this.publish();
    this.formSubmit.emit(this.result());
  }

  // True when every visible field is valid. If not, the errors show and the first one gets the focus
  checkFields(focus = true): boolean {
    this.refresh();
    const form = this.form();
    if (!form.invalid) return true;
    // Not the hidden ones, which would show up with an error
    for (const { field } of this.views()) {
      const control = form.controls[field.name];
      control.markAsTouched();
      // Some fields only turn red once edited
      control.markAsDirty();
    }
    const first = this.views().find(({ field }) => form.controls[field.name].invalid);
    if (first && focus) this.focus(first.field.name);
    return false;
  }

  // Back to the [value] given, or the default values, without errors
  reset() {
    // Written even when the value is the same: a date half typed goes away
    this.load(true);
    this.form().markAsPristine();
    this.form().markAsUntouched();
    this.state.update((n) => n + 1);
    this.publish();
  }

  // Focuses a visible field
  focus(name: string) {
    const host = this.host.nativeElement;
    const area = [...host.querySelectorAll<HTMLElement>('[data-field]')].find(
      (element) => element.dataset['field'] === name,
    );
    const field =
      area?.querySelector<HTMLElement>(`[id="${CSS.escape(`${this.id}-${name}`)}"]`) ??
      area?.querySelector<HTMLElement>(
        'input:not([tabindex="-1"]), select, textarea, button:not([tabindex="-1"]), [tabindex="0"]',
      );
    field?.focus();
  }

  protected control(name: string): FormControl {
    return this.form().controls[name];
  }

  protected labelsOf(options: SelectButtonOption<unknown>[]): string[] {
    return options.map((option) => option.label);
  }

  // For the components that are not form controls: slider, select button, stars
  protected pick(name: string, value: unknown) {
    const control = this.control(name);
    control.markAsDirty();
    control.markAsTouched();
    control.setValue(value);
  }

  // Message under a field, once left or sent
  protected errorOf(field: DynamicFormField): string {
    this.state();
    const control = this.control(field.name);
    if (!control.touched || !control.errors) return '';
    // A mask or a date not finished has no value yet: say that rather than "required"
    const errors = Object.entries(control.errors);
    const [key, params] = errors.find(([name]) => name !== 'required') ?? errors[0];
    if (key === 'custom') return this.language.t(params);
    const message = field.messages?.[key as keyof typeof field.messages];
    return this.language.t(message ?? `form.${key}`, typeof params === 'object' ? params : {});
  }

  // Required and empty, with no other error to explain
  protected isOnlyMissing(field: DynamicFormField): boolean {
    this.state();
    const errors = Object.keys(this.control(field.name).errors ?? {});
    return errors.length === 1 && errors[0] === 'required';
  }

  protected hasNoInvalidLook(field: DynamicFormField): boolean {
    return NO_INVALID_LOOK.has(field.type);
  }

  protected onSubmit(event: Event) {
    // Not to a form around, nor to the page
    event.preventDefault();
    event.stopPropagation();
    this.submit();
  }

  private check(condition: FormCondition | undefined, missing: boolean, value: DynamicFormValue) {
    return condition === undefined ? missing : checkFormCondition(condition, value, this.data());
  }

  private optionsOf(options: FormOptions, value: DynamicFormValue): SelectButtonOption<unknown>[] {
    const list = typeof options === 'function' ? options(value, this.data()) : options;
    return list.map((option) =>
      typeof option === 'object' ? option : { label: String(option), value: option },
    );
  }

  private inputsOf(
    inputs: Extract<DynamicFormField, { type: 'component' }>['inputs'],
    value: DynamicFormValue,
  ): Record<string, unknown> {
    return (typeof inputs === 'function' ? inputs(value, this.data()) : inputs) ?? {};
  }

  // Value of a field in the [value] given, or its default one
  private startOf(field: DynamicFormField): unknown {
    const given = untracked(this.value)[field.name];
    return given === undefined ? defaultOf(field) : given;
  }

  private load(always = false) {
    const { controls } = this.form();
    for (const field of this.fields()) {
      const given = this.initial[field.name];
      const value = given === undefined ? defaultOf(field) : given;
      const control = controls[field.name];
      if (always || control.value !== value) control.setValue(value, { emitEvent: false });
    }
    this.raw.set(this.form().getRawValue());
    this.refresh();
  }

  private onEdit(name: string, value: unknown) {
    // Also called when a field only checks its value again
    if (this.raw()[name] === value) return;
    this.raw.update((raw) => ({ ...raw, [name]: value }));
    if (this.dropMissingOptions(name)) return;
    this.refresh();
    this.publish();
  }

  // Options that depend on the edited field: a value no longer offered goes away.
  // True when one did: its own edit has done the rest
  private dropMissingOptions(edited: string): boolean {
    for (const { field, options } of this.views()) {
      if (field.name === edited || !('options' in field)) continue;
      if (typeof field.options !== 'function') continue;
      const control = this.control(field.name);
      const value = control.value;
      if (isEmptyFormValue(value)) continue;
      if (field.type === 'autocomplete') {
        const text = (label: string) => this.language.t(label);
        if (!field.forceSelection || options.some(({ label }) => text(label) === value)) continue;
        control.setValue(null);
        return true;
      }
      const offered = (item: unknown) => options.some((option) => option.value === item);
      if (Array.isArray(value)) {
        const kept = value.filter(offered);
        if (kept.length === value.length) continue;
        control.setValue(kept);
        return true;
      }
      if (offered(value)) continue;
      control.setValue(null);
      return true;
    }
    return false;
  }

  // Disables the controls of the hidden and disabled fields, which takes them out of the
  // validation, and checks the others again
  private refresh() {
    const form = this.form();
    const enabled = new Set(
      this.views()
        .filter((view) => !view.disabled)
        .map((view) => view.field.name),
    );
    for (const [name, control] of Object.entries(form.controls)) {
      const options = { emitEvent: false, onlySelf: true };
      if (!enabled.has(name)) {
        if (control.enabled) control.disable(options);
      } else if (control.disabled) control.enable(options);
      else control.updateValueAndValidity(options);
    }
    form.updateValueAndValidity({ emitEvent: false });
    this.state.update((n) => n + 1);
  }

  private result(): DynamicFormValue {
    const names = new Set(this.fields().map((field) => field.name));
    const others = Object.entries(this.initial).filter(([key]) => !names.has(key));
    return { ...Object.fromEntries(others), ...this.shown() };
  }

  private publish() {
    const result = this.result();
    if (sameValues(result, this.value())) return;
    this.synced = result;
    this.value.set(result);
  }

  // The masks, phones and dates also have their own rules, in their component
  private validate(field: DynamicFormField, value: unknown): ValidationErrors | null {
    return untracked(() => {
      const view = this.views().find((view) => view.field === field);
      if (!view) return null;
      if (isMissing(field, value)) {
        if (view.required) return { required: true };
      } else {
        const error = this.checkRules(field, value);
        if (error) return error;
      }
      const custom = field.validate?.(value, this.shown(), this.data());
      return custom ? { custom } : null;
    });
  }

  private checkRules(field: DynamicFormField, value: unknown): ValidationErrors | null {
    if (field.type === 'number') {
      const number = value as number;
      if (field.min !== undefined && number < field.min) return { min: { min: field.min } };
      if (field.max !== undefined && number > field.max) return { max: { max: field.max } };
      return null;
    }
    const text = String(value);
    if (field.type === 'email' && Validators.email(new FormControl(text))) return { email: true };
    if (field.type === 'url' && !/^https?:\/\/[^\s/]+\S*$/i.test(text)) return { url: true };
    if ('minLength' in field && field.minLength !== undefined && text.length < field.minLength) {
      return { minLength: { min: field.minLength } };
    }
    if ('maxLength' in field && field.maxLength !== undefined && text.length > field.maxLength) {
      return { maxLength: { max: field.maxLength } };
    }
    if ('pattern' in field && field.pattern !== undefined) {
      const { source, flags } = new RegExp(field.pattern);
      if (!new RegExp(`^(?:${source})$`, flags.replace(/[gy]/g, '')).test(text)) {
        return { pattern: true };
      }
    }
    return null;
  }
}
