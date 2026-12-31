import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { InputNumberComponent } from './input-number.component';

type InputNumberArgs = {
  model: number | null;
  min: number;
  max: number;
  step: number;
  minFractionDigits: number;
  maxFractionDigits: number;
  prefix: string;
  suffix: string;
  placeholder: string;
  ariaLabel: string;
  showArrows: boolean;
  loop: boolean;
  fluid: boolean;
  disabled: boolean;
};

const meta: Meta<InputNumberArgs> = {
  title: 'Forms/InputNumber',
  component: InputNumberComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, InputNumberComponent] })],
  args: {
    model: 12,
    min: 0,
    max: 1000,
    step: 1,
    minFractionDigits: 0,
    maxFractionDigits: 0,
    prefix: '',
    suffix: '',
    placeholder: '',
    ariaLabel: 'Quantity',
    showArrows: false,
    loop: false,
    fluid: false,
    disabled: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-input-number [min]="min" [max]="max" [step]="step" [minFractionDigits]="minFractionDigits"
        [maxFractionDigits]="maxFractionDigits" [prefix]="prefix" [suffix]="suffix" [placeholder]="placeholder"
        [ariaLabel]="ariaLabel" [showArrows]="showArrows" [loop]="loop" [fluid]="fluid" [disabled]="disabled" [(ngModel)]="model" />`,
  }),
};
export default meta;
type Story = StoryObj<InputNumberArgs>;

export const Playground: Story = {};
/** Up and down buttons: hold one to go on. */
export const Arrows: Story = { args: { showArrows: true, max: 20 } };
/** `loop`: after the max comes the min. */
export const Loop: Story = { args: { showArrows: true, loop: true, model: 350, max: 359, step: 5, suffix: '°', ariaLabel: 'Angle' } };
export const Price: Story = {
  args: { model: 1290.5, max: 10000, step: 0.5, minFractionDigits: 3, maxFractionDigits: 3, suffix: ' TND', ariaLabel: 'Price' },
};
export const Percentage: Story = { args: { model: 20, max: 100, step: 5, suffix: '%', ariaLabel: 'Discount' } };
export const Disabled: Story = { args: { disabled: true } };
