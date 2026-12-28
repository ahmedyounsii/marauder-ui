import type { Meta, StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { SliderComponent } from './slider.component';

type SliderArgs = Omit<SliderComponent, 'fill' | 'onInput'>;

const meta: Meta<SliderArgs> = {
  title: 'Forms/Slider',
  component: SliderComponent,
  args: {
    value: 40,
    min: 0,
    max: 100,
    step: 1,
    ariaLabel: 'Taille du texte',
    disabled: false,
    valueChange: fn() as never,
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="max-width:320px">
        <m-slider [value]="value" [min]="min" [max]="max" [step]="step" [ariaLabel]="ariaLabel"
          [disabled]="disabled" (valueChange)="value = $event; valueChange($event)" />
        <output style="margin-top:8px;font-size:13px">{{ value }}</output>
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<SliderArgs>;

export const Playground: Story = {};
export const Disabled: Story = { args: { disabled: true } };
