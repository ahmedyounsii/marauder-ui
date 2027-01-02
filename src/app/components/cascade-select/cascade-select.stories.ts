import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { type CascadeOption, CascadeSelectComponent } from './cascade-select.component';

const OPTIONS: CascadeOption<string>[] = [
  {
    value: 'tn',
    label: 'Tunisia',
    children: [
      {
        value: 'sousse',
        label: 'Sousse',
        children: [
          { value: 'hammam-sousse', label: 'Hammam Sousse' },
          { value: 'msaken', label: 'Msaken' },
        ],
      },
      { value: 'sfax', label: 'Sfax' },
    ],
  },
  {
    value: 'fr',
    label: 'France',
    children: [
      { value: 'paris', label: 'Paris' },
      { value: 'lyon', label: 'Lyon', disabled: true },
    ],
  },
  { value: 'mc', label: 'Monaco' },
];

type CascadeSelectArgs = {
  model: string | null;
  selectParents: boolean;
  showPath: boolean;
  showClear: boolean;
  disabled: boolean;
  invalid: boolean;
  fluid: boolean;
};

const meta: Meta<CascadeSelectArgs> = {
  title: 'Forms/CascadeSelect',
  component: CascadeSelectComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, CascadeSelectComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Field that picks step by step: each choice opens the next list beside it. Keyboard: up / down, right opens, left goes back, Enter picks. An option with `leaf: false` and no `children` asks for them with `(loadChildren)`. The look is the one of `m-select`, with its `--m-select-*` variables.',
      },
    },
  },
  args: {
    model: null,
    selectParents: false,
    showPath: true,
    showClear: true,
    disabled: false,
    invalid: false,
    fluid: false,
  },
  render: (args) => ({
    props: { ...args, options: OPTIONS },
    template: `
      <m-cascade-select style="min-width:280px" ariaLabel="City" placeholder="Choose a city" [options]="options"
        [selectParents]="selectParents" [showPath]="showPath" [showClear]="showClear" [disabled]="disabled"
        [invalid]="invalid" [fluid]="fluid" [(ngModel)]="model" />`,
  }),
};
export default meta;
type Story = StoryObj<CascadeSelectArgs>;

export const Playground: Story = {};
export const WithValue: Story = { args: { model: 'msaken' } };
/** A double click, or Space, picks an option that has children. */
export const SelectParents: Story = { args: { selectParents: true, model: 'sousse' } };
/** The lists are loaded when they open. */
export const Lazy: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: {
      model: null,
      options: [
        { value: 'a', label: 'Orders', leaf: false },
        { value: 'b', label: 'Invoices', leaf: false },
      ],
      load(this: { options: CascadeOption<string>[] }, option: CascadeOption<string>) {
        setTimeout(() => {
          const children = [1, 2, 3].map((i) => ({
            value: `${option.value}-${i}`,
            label: `${option.label} ${i}`,
          }));
          this.options = this.options.map((other) =>
            other.value === option.value ? { ...other, children } : other,
          );
        }, 600);
      },
    },
    template: `
      <m-cascade-select style="min-width:280px" ariaLabel="Document" placeholder="Choose a document"
        [options]="options" [(ngModel)]="model" (loadChildren)="load($event)" />`,
  }),
};
