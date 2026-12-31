import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { KnobComponent } from './knob.component';

type KnobArgs = {
  value: number;
  min: number;
  max: number;
  step: number;
  size: number;
  strokeWidth: number;
  showValue: boolean;
  prefix: string;
  suffix: string;
  ariaLabel: string;
  disabled: boolean;
  readonly: boolean;
  valueChange: (value: number) => void;
};

const meta: Meta<KnobArgs> = {
  title: 'Forms/Knob',
  component: KnobComponent,
  decorators: [moduleMetadata({ imports: [KnobComponent, FormsModule] })],
  parameters: {
    docs: {
      description: {
        component:
          'Round dial to pick a number: drag around it, click on it, or use the keyboard (arrows, Page up / down, Home / End). Works with `[(ngModel)]` or `[(value)]`.',
      },
    },
  },
  argTypes: { strokeWidth: { control: { type: 'range', min: 2, max: 30 } } },
  args: {
    value: 40,
    min: 0,
    max: 100,
    step: 1,
    size: 120,
    strokeWidth: 10,
    showValue: true,
    prefix: '',
    suffix: '',
    ariaLabel: 'Volume',
    disabled: false,
    readonly: false,
    valueChange: fn(),
  },
  render: (args) => ({
    props: args,
    template: `
      <m-knob [value]="value" [min]="min" [max]="max" [step]="step" [size]="size" [strokeWidth]="strokeWidth"
        [showValue]="showValue" [prefix]="prefix" [suffix]="suffix" [ariaLabel]="ariaLabel" [disabled]="disabled"
        [readonly]="readonly" (valueChange)="value = $event; valueChange($event)" />`,
  }),
};
export default meta;
type Story = StoryObj<KnobArgs>;

export const Playground: Story = {};

export const Percentage: Story = {
  args: { value: 75, step: 5, suffix: '%', ariaLabel: 'Discount' },
};

/** With a negative `min`, the colored arc starts at 0. */
export const NegativeValues: Story = {
  args: { value: -20, min: -50, max: 50, ariaLabel: 'Brightness' },
};

export const DecimalSteps: Story = {
  args: { value: 1.5, min: 0, max: 5, step: 0.1, ariaLabel: 'Outline width' },
};

export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:24px">
        <m-knob [value]="30" [size]="60" ariaLabel="Small" />
        <m-knob [value]="50" [size]="100" ariaLabel="Medium" />
        <m-knob [value]="70" [size]="160" [strokeWidth]="6" ariaLabel="Large, thin line" />
      </div>`,
  }),
};

/** `--m-knob-color`, `--m-knob-track-bg` and `--m-knob-text-color`. */
export const Colors: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:24px">
        <m-knob [value]="80" ariaLabel="Green" style="--m-knob-color: var(--m-green-500)" />
        <m-knob [value]="50" ariaLabel="Orange" style="--m-knob-color: var(--m-amber-500)" />
        <m-knob [value]="20" ariaLabel="Red"
          style="--m-knob-color: var(--m-red-500); --m-knob-track-bg: var(--m-red-100); --m-knob-text-color: var(--m-red-600)" />
      </div>`,
  }),
};

/** `--m-knob-radius` rounds the ends of the arc. It follows `--m-input-radius`. */
export const Radius: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:24px">
        <m-knob [value]="60" ariaLabel="Straight ends" style="--m-knob-radius: 0px" />
        <m-knob [value]="60" ariaLabel="Slightly rounded ends" style="--m-knob-radius: 2px" />
        <m-knob [value]="60" ariaLabel="Round ends" style="--m-knob-radius: 999px" />
      </div>`,
  }),
};

export const WithNgModel: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { size: 24 },
    template: `
      <m-knob [(ngModel)]="size" [min]="8" [max]="72" suffix="px" ariaLabel="Text size" />
      <p style="margin-top:12px" [style.font-size.px]="size">Your text</p>`,
  }),
};

/** Shows a value, as a gauge. */
export const ReadOnly: Story = { args: { value: 64, suffix: '%', readonly: true, ariaLabel: 'Stock left' } };

export const Disabled: Story = { args: { disabled: true } };
