import type { Type } from '@angular/core';
import type { ColorPreset } from '../color-picker/color-picker.component';
import type { OtpCharacters } from '../input-otp/input-otp.component';
import type { InputType } from '../input/input.component';
import type { DynamicFormValue, FormCondition } from './form-conditions';

// Plain texts and numbers are their own label
export type FormOption =
  | string
  | number
  | {
      // Translation key (or plain text)
      label: string;
      value: unknown;
      // Icon class, shown by 'selectbutton'
      icon?: string;
    };

// A list, or a function when it depends on the other fields or on [data]
export type FormOptions =
  | readonly FormOption[]
  | ((value: DynamicFormValue, data: DynamicFormValue) => readonly FormOption[]);

// Keys of the messages that a field can replace
export type FormErrorKey =
  | 'required'
  | 'email'
  | 'url'
  | 'min'
  | 'max'
  | 'minLength'
  | 'maxLength'
  | 'pattern'
  | 'mask'
  | 'phone'
  | 'date'
  | 'dateRange';

type FieldBase = {
  // Key of the field in the value of the form
  name: string;
  // Translation key (or plain text), as the other texts below
  label?: string;
  placeholder?: string;
  // Help under the field, replaced by the error if any
  hint?: string;
  defaultValue?: unknown;
  // Shown only when true. A hidden field is neither validated nor in the value,
  // and gets back what was typed when it is shown again
  visible?: FormCondition;
  // A checkbox or a switch must be on
  required?: FormCondition;
  // Not validated, but still in the value
  disabled?: FormCondition;
  // Columns taken, see [columns]
  span?: number;
  // Own rule: returns the error (translation key or plain text), or null
  validate?: (
    value: unknown,
    form: DynamicFormValue,
    data: DynamicFormValue,
  ) => string | null | undefined;
  // Other messages: { required: 'Tell us your name' }
  messages?: Partial<Record<FormErrorKey, string>>;
};

type TextRules = {
  minLength?: number;
  maxLength?: number;
  // The whole text must match
  pattern?: string | RegExp;
};

type RangeRules = { min?: number; max?: number; step?: number };

// One type per form component
export type DynamicFormField = FieldBase &
  (
    | ({ type: InputType; icon?: string; autocomplete?: string } & TextRules)
    | ({ type: 'textarea'; rows?: number; autoresize?: boolean } & TextRules)
    // feedback: strength meter, for new passwords
    | ({ type: 'password'; feedback?: boolean; autocomplete?: string } & TextRules)
    | ({
        type: 'number';
        prefix?: string;
        suffix?: string;
        maxFractionDigits?: number;
        // Up and down buttons
        showArrows?: boolean;
        locale?: string;
      } & RangeRules)
    | { type: 'mask'; mask: string; unmask?: boolean; icon?: string }
    // One-time code, one character per cell
    | { type: 'otp'; length?: number; characters?: OtpCharacters; masked?: boolean }
    // country: the one picked at first, e.g. 'tn'. codes: the only ones offered
    | { type: 'phone'; country?: string; codes?: readonly string[] }
    // The value is the text. forceSelection: only an option can be the value
    | { type: 'autocomplete'; options: FormOptions; forceSelection?: boolean }
    // The value is an array with multiple
    | {
        type: 'select';
        options: FormOptions;
        multiple?: boolean;
        filter?: boolean;
        showClear?: boolean;
      }
    | { type: 'radio' | 'selectbutton'; options: FormOptions }
    | { type: 'country' | 'currency'; codes?: readonly string[] }
    // The value is a text, '2026-12-31' (an array of two with range), or Dates with dataType 'date'
    | {
        type: 'date';
        range?: boolean;
        dataType?: 'date' | 'string';
        min?: Date | string;
        max?: Date | string;
        disabledDays?: readonly number[];
      }
    // The value is '14:30'
    | { type: 'time'; hourFormat?: '12' | '24'; step?: number; min?: string; max?: string }
    // The value is '#1e90ff'. alpha: the opacity too, '#1e90ff80'
    | { type: 'color'; alpha?: boolean; presets?: readonly ColorPreset[]; showClear?: boolean }
    // The value is an array of files. maxFileSize in bytes
    | {
        type: 'file';
        multiple?: boolean;
        accept?: string;
        maxFileSize?: number;
        maxFiles?: number;
        preview?: boolean;
      }
    | { type: 'checkbox' | 'switch' }
    | ({ type: 'slider' } & RangeRules)
    | ({ type: 'knob'; prefix?: string; suffix?: string } & RangeRules)
    // 1 to 5, 0: not rated
    | { type: 'rating' }
    // Any component with a `value` model (value = model()), or a ControlValueAccessor. It also gets
    // inputId, ariaLabel, placeholder, disabled, required and invalid, if it has these inputs
    | {
        type: 'component';
        component: Type<unknown>;
        // Its other inputs, or a function when they depend on the fields or on [data]
        inputs?:
          | Record<string, unknown>
          | ((value: DynamicFormValue, data: DynamicFormValue) => Record<string, unknown>);
      }
  );

export type DynamicFormFieldType = DynamicFormField['type'];
