import type { Meta, StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { SelectButtonComponent } from './selectbutton.component';

const meta: Meta<SelectButtonComponent> = {
  title: 'Forms/SelectButton',
  component: SelectButtonComponent,
  argTypes: { layout: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
  args: {
    options: [
      { value: 'front', label: 'Front' },
      { value: 'back', label: 'Back' },
    ],
    value: 'front',
    ariaLabel: 'Side of the T-shirt',
    layout: 'horizontal',
    fluid: false,
    disabled: false,
    valueChange: fn() as never,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-selectbutton [options]="options" [value]="value" [ariaLabel]="ariaLabel" [layout]="layout"
        [fluid]="fluid" [disabled]="disabled" (valueChange)="value = $event; valueChange($event)" />`,
  }),
};
export default meta;
type Story = StoryObj<SelectButtonComponent>;

export const Playground: Story = {};

export const WithIconsAndCounts: Story = {
  args: {
    ariaLabel: 'Orders',
    value: 'pending',
    options: [
      { value: 'pending', label: 'Pending', icon: 'mi mi-alarm', count: 4 },
      { value: 'delivery', label: 'Out for delivery', icon: 'mi mi-delivery', count: 2 },
      { value: 'done', label: 'Delivered', icon: 'mi mi-tick-circle' },
    ],
  },
};

export const Vertical: Story = {
  args: {
    ariaLabel: 'Mode',
    layout: 'vertical',
    value: 'light',
    options: [
      { value: 'light', label: 'Light', icon: 'mi mi-sun-1' },
      { value: 'dark', label: 'Dark', icon: 'mi mi-moon' },
      { value: 'system', label: 'System', icon: 'mi mi-monitor-1' },
    ],
  },
};
