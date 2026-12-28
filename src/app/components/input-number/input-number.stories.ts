import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { InputNumberComponent } from './input-number.component';

type InputNumberArgs = Partial<InputNumberComponent> & { model: number | null };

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
    ariaLabel: 'Quantité',
    fluid: false,
    disabled: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-input-number [min]="min" [max]="max" [step]="step" [minFractionDigits]="minFractionDigits"
        [maxFractionDigits]="maxFractionDigits" [prefix]="prefix" [suffix]="suffix" [placeholder]="placeholder"
        [ariaLabel]="ariaLabel" [fluid]="fluid" [disabled]="disabled" [(ngModel)]="model" />`,
  }),
};
export default meta;
type Story = StoryObj<InputNumberArgs>;

export const Playground: Story = {};
export const Price: Story = {
  args: { model: 1290.5, max: 10000, step: 0.5, minFractionDigits: 3, maxFractionDigits: 3, suffix: ' DT', ariaLabel: 'Prix' },
};
export const Percentage: Story = { args: { model: 20, max: 100, step: 5, suffix: ' %', ariaLabel: 'Remise' } };
export const Disabled: Story = { args: { disabled: true } };
