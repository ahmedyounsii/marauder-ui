import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { ButtonComponent } from '../button/button.component';
import { DynamicFormComponent } from './dynamic-form.component';
import type { DynamicFormValue } from './form-conditions';
import type { DynamicFormField } from './form-fields';

type DynamicFormArgs = {
  fields: DynamicFormField[];
  data: DynamicFormValue;
  value: DynamicFormValue;
  columns: number;
  layout: 'vertical' | 'horizontal';
  submitLabel: string;
  loading: boolean;
  disabled: boolean;
  formSubmit: (value: DynamicFormValue) => void;
};

const CUSTOMER: DynamicFormField[] = [
  {
    name: 'kind',
    type: 'radio',
    label: 'You are',
    required: true,
    defaultValue: 'person',
    span: 2,
    options: [
      { label: 'A person', value: 'person' },
      { label: 'A company', value: 'company' },
    ],
  },
  { name: 'name', type: 'text', label: 'Name', required: true, minLength: 2 },
  { name: 'email', type: 'email', label: 'Email', icon: 'mi mi-mail', required: true },
  {
    name: 'company',
    type: 'text',
    label: 'Company name',
    required: true,
    visible: { field: 'kind', equals: 'company' },
  },
  {
    name: 'employees',
    type: 'number',
    label: 'Employees',
    min: 1,
    visible: { field: 'kind', equals: 'company' },
  },
  { name: 'delivery', type: 'switch', label: 'Deliver to my home', span: 2 },
  {
    name: 'address',
    type: 'textarea',
    label: 'Address',
    required: true,
    span: 2,
    visible: { field: 'delivery' },
  },
];

const CITIES: Record<string, string[]> = {
  tn: ['Tunis', 'Sfax', 'Sousse'],
  fr: ['Paris', 'Lyon', 'Marseille'],
};

const meta: Meta<DynamicFormArgs> = {
  title: 'Forms/DynamicForm',
  component: DynamicFormComponent,
  decorators: [moduleMetadata({ imports: [DynamicFormComponent, ButtonComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Form built from a list of `fields`: a `type` per form component, a `label`, rules, and conditions. `visible`, `required` and `disabled` take a boolean, a rule on another field (`{ field: "kind", equals: "company" }`) or on `[data]` (`{ data: "user.role", in: ["admin"] }`), a group (`all`, `any`, `not`) or a function `(value, data) => boolean`. A hidden field is neither validated nor in the value.',
      },
    },
  },
  argTypes: { layout: { control: 'inline-radio', options: ['vertical', 'horizontal'] } },
  args: {
    fields: CUSTOMER,
    data: {},
    value: {},
    columns: 2,
    layout: 'vertical',
    submitLabel: '',
    loading: false,
    disabled: false,
    formSubmit: fn(),
  },
  render: (args) => ({
    props: args,
    template: `
      <m-dynamic-form style="max-width:720px" [fields]="fields" [data]="data" [(value)]="value"
        [columns]="columns" [layout]="layout" [submitLabel]="submitLabel" [loading]="loading" [disabled]="disabled"
        (formSubmit)="formSubmit($event)" />
      <pre style="margin-top:16px;font-size:12px;white-space:pre-wrap">{{ value | json }}</pre>`,
  }),
};
export default meta;
type Story = StoryObj<DynamicFormArgs>;

/** Pick "A company" or turn the delivery on: more fields show. */
export const Playground: Story = {};

/** One field per row, the label on the left. `--m-dynamic-form-label-width` sets its width. */
export const Horizontal: Story = { args: { layout: 'horizontal' } };

/** Conditions on `[data]`: the discount is for the sales team, and the price is locked for the others. */
export const ConditionsOnData: Story = {
  args: {
    data: { user: { role: 'sales' } },
    fields: [
      { name: 'product', type: 'text', label: 'Product', required: true },
      {
        name: 'price',
        type: 'number',
        label: 'Price',
        suffix: ' €',
        defaultValue: 120,
        disabled: { data: 'user.role', notIn: ['admin', 'sales'] },
      },
      {
        name: 'discount',
        type: 'number',
        label: 'Discount',
        suffix: '%',
        min: 0,
        max: 50,
        visible: { data: 'user.role', in: ['admin', 'sales'] },
      },
      {
        name: 'reason',
        type: 'text',
        label: 'Reason for the discount',
        hint: 'Required above 20%',
        required: { field: 'discount', gt: 20 },
        visible: { field: 'discount', gt: 0 },
      },
    ],
  },
  render: (args) => ({
    props: args,
    template: `
      <p style="display:flex;gap:8px;margin:0 0 16px">
        <m-button size="sm" variant="outlined" (click)="data = { user: { role: 'sales' } }">Sales</m-button>
        <m-button size="sm" variant="outlined" (click)="data = { user: { role: 'guest' } }">Guest</m-button>
      </p>
      <m-dynamic-form style="max-width:720px" [fields]="fields" [data]="data" [(value)]="value"
        [columns]="columns" [layout]="layout" (formSubmit)="formSubmit($event)" />
      <pre style="margin-top:16px;font-size:12px">{{ value | json }}</pre>`,
  }),
};

/** `options` as a function: the cities follow the country. `validate` compares two fields. */
export const DependentFields: Story = {
  args: {
    fields: [
      { name: 'country', type: 'country', label: 'Country', codes: ['tn', 'fr'], required: true },
      {
        name: 'city',
        type: 'select',
        label: 'City',
        placeholder: 'Choose a city',
        required: true,
        disabled: { field: 'country', empty: true },
        options: (value) => CITIES[String(value['country'])] ?? [],
      },
      {
        name: 'password',
        type: 'password',
        label: 'Password',
        feedback: true,
        required: true,
        minLength: 8,
      },
      {
        name: 'confirm',
        type: 'password',
        label: 'Confirm the password',
        autocomplete: 'new-password',
        required: true,
        validate: (value, form) =>
          value === form['password'] ? null : "The passwords don't match",
      },
    ],
  },
};

/** Every type of field. */
export const AllTypes: Story = {
  args: {
    fields: [
      { name: 'text', type: 'text', label: 'text' },
      { name: 'email', type: 'email', label: 'email' },
      { name: 'tel', type: 'tel', label: 'tel' },
      { name: 'url', type: 'url', label: 'url', placeholder: 'https://' },
      { name: 'search', type: 'search', label: 'search', icon: 'mi mi-search-1' },
      { name: 'password', type: 'password', label: 'password' },
      { name: 'number', type: 'number', label: 'number', min: 0, max: 10, showArrows: true },
      { name: 'mask', type: 'mask', label: 'mask', mask: '99/99' },
      { name: 'otp', type: 'otp', label: 'otp' },
      { name: 'phone', type: 'phone', label: 'phone', country: 'tn' },
      {
        name: 'autocomplete',
        type: 'autocomplete',
        label: 'autocomplete',
        options: ['Tunis', 'Sfax', 'Sousse'],
      },
      {
        name: 'select',
        type: 'select',
        label: 'select',
        options: ['S', 'M', 'L'],
        showClear: true,
      },
      {
        name: 'multiple',
        type: 'select',
        label: 'select (multiple)',
        options: ['S', 'M', 'L'],
        multiple: true,
      },
      { name: 'country', type: 'country', label: 'country' },
      { name: 'currency', type: 'currency', label: 'currency' },
      { name: 'date', type: 'date', label: 'date' },
      { name: 'range', type: 'date', label: 'date (range)', range: true },
      { name: 'time', type: 'time', label: 'time' },
      { name: 'color', type: 'color', label: 'color' },
      { name: 'radio', type: 'radio', label: 'radio', options: ['S', 'M', 'L'] },
      {
        name: 'selectbutton',
        type: 'selectbutton',
        label: 'selectbutton',
        options: ['S', 'M', 'L'],
      },
      { name: 'rating', type: 'rating', label: 'rating' },
      { name: 'slider', type: 'slider', label: 'slider', defaultValue: 40 },
      { name: 'knob', type: 'knob', label: 'knob', defaultValue: 60, suffix: '%' },
      { name: 'checkbox', type: 'checkbox', label: 'checkbox' },
      { name: 'switch', type: 'switch', label: 'switch' },
      { name: 'textarea', type: 'textarea', label: 'textarea', span: 2 },
      { name: 'file', type: 'file', label: 'file', multiple: true, span: 2 },
    ],
  },
};

/** `<div formActions>` replaces the Save button. `reset()` goes back to the first values. */
export const OwnButtons: Story = {
  args: { value: { id: 7, kind: 'person', name: 'Amine', email: 'amine@example.com' } },
  render: (args) => ({
    props: args,
    template: `
      <m-dynamic-form #form style="max-width:720px" [fields]="fields" [(value)]="value" [columns]="columns" [layout]="layout"
        (formSubmit)="formSubmit($event)">
        <div formActions style="display:flex;gap:8px">
          <m-button  severity="secondary" variant="outlined" (click)="form.reset()">Cancel</m-button>
          <m-button  type="submit" icon="mi mi-tick">Create the customer</m-button>
        </div>
      </m-dynamic-form>`,
  }),
};
