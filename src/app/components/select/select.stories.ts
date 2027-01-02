import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { SelectComponent } from './select.component';

const PRODUCTS = [
  { id: 'tshirt', name: 'T-shirt', icon: 'mi mi-bag-1' },
  { id: 'hoodie', name: 'Hoodie', icon: 'mi mi-bag-2' },
  { id: 'cap', name: 'Cap', icon: 'mi mi-bag-3' },
  { id: 'totebag', name: 'Tote bag', icon: 'mi mi-bag-4' },
  { id: 'mug', name: 'Mug', icon: 'mi mi-bag-5' },
];

type SelectArgs = {
  model: unknown;
  placeholder: string;
  multiple: boolean;
  filter: boolean;
  showClear: boolean;
  disabled: boolean;
  fluid: boolean;
  ariaLabel: string;
};

const meta: Meta<SelectArgs> = {
  title: 'Forms/Select',
  component: SelectComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, SelectComponent] })],
  args: {
    model: null,
    placeholder: 'Choose a product',
    ariaLabel: 'Product',
    multiple: false,
    filter: false,
    showClear: false,
    disabled: false,
    fluid: false,
  },
  render: (args) => ({
    props: { ...args, options: PRODUCTS },
    template: `
      <m-select style="min-width:260px" [options]="options" optionLabel="name" optionValue="id"
        [placeholder]="placeholder" [ariaLabel]="ariaLabel" [multiple]="multiple" [filter]="filter"
        [showClear]="showClear" [fluid]="fluid" [disabled]="disabled" [(ngModel)]="model" />`,
  }),
};
export default meta;
type Story = StoryObj<SelectArgs>;

export const Playground: Story = {};
export const WithFilter: Story = { args: { filter: true, showClear: true, model: 'hoodie' } };
export const Multiple: Story = { args: { multiple: true, model: ['tshirt', 'cap'] } };
/** `lazy`: long lists are drawn while scrolling. */
export const Lazy: Story = {
  args: { filter: true, model: 1 },
  render: (args) => ({
    props: {
      ...args,
      options: Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, name: `Order ORD-${i + 1}` })),
    },
    template: `
      <m-select lazy style="min-width:260px" [options]="options" optionLabel="name" optionValue="id"
        ariaLabel="Order" [filter]="filter" [(ngModel)]="model" />`,
  }),
};

export const Disabled: Story = { args: { disabled: true, model: 'mug' } };

export const CustomTemplates: Story = {
  args: { model: 'cap' },
  render: (args) => ({
    props: { ...args, options: PRODUCTS },
    template: `
      <m-select style="min-width:260px" [options]="options" optionLabel="name" optionValue="id"
        [ariaLabel]="ariaLabel" [(ngModel)]="model">
        <ng-template #item let-option><i [class]="option.icon" aria-hidden="true"></i> {{ option.name }}</ng-template>
        <ng-template #selectedItem let-option><i [class]="option.icon" aria-hidden="true"></i> {{ option.name }}</ng-template>
      </m-select>`,
  }),
};

/** `optionGroup`: the field with the group of each option, or a function. */
export const Groups: Story = {
  args: { filter: true, model: 'cap' },
  render: (args) => ({
    props: {
      ...args,
      options: PRODUCTS.map((product, i) => ({ ...product, kind: i < 2 ? 'Clothes' : 'Accessories' })),
    },
    template: `
      <m-select style="min-width:260px" optionGroup="kind" [options]="options" optionLabel="name" optionValue="id"
        [ariaLabel]="ariaLabel" [filter]="filter" [(ngModel)]="model" />`,
  }),
};

/** `virtualScroll`: only the visible options are in the page, here out of 50 000. */
export const VirtualScroll: Story = {
  args: { filter: true, model: 40_000 },
  render: (args) => ({
    props: {
      ...args,
      options: Array.from({ length: 50_000 }, (_, i) => ({ id: i + 1, name: `Order ORD-${i + 1}` })),
    },
    template: `
      <m-select virtualScroll style="min-width:260px" [options]="options" optionLabel="name" optionValue="id"
        ariaLabel="Order" [filter]="filter" [(ngModel)]="model" />`,
  }),
};
