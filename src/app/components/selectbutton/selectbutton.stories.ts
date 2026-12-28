import type { Meta, StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { SelectButtonComponent } from './selectbutton.component';

const meta: Meta<SelectButtonComponent> = {
  title: 'Forms/SelectButton',
  component: SelectButtonComponent,
  argTypes: { layout: { control: 'inline-radio', options: ['horizontal', 'vertical'] } },
  args: {
    options: [
      { value: 'front', label: 'Devant' },
      { value: 'back', label: 'Dos' },
    ],
    value: 'front',
    ariaLabel: 'Face du t-shirt',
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
    ariaLabel: 'Commandes',
    value: 'pending',
    options: [
      { value: 'pending', label: 'En attente', icon: 'mi mi-alarm', count: 4 },
      { value: 'delivery', label: 'En livraison', icon: 'mi mi-delivery', count: 2 },
      { value: 'done', label: 'Livrées', icon: 'mi mi-tick-circle' },
    ],
  },
};

export const Vertical: Story = {
  args: {
    ariaLabel: 'Mode',
    layout: 'vertical',
    value: 'light',
    options: [
      { value: 'light', label: 'Clair', icon: 'mi mi-sun-1' },
      { value: 'dark', label: 'Sombre', icon: 'mi mi-moon' },
      { value: 'system', label: 'Système', icon: 'mi mi-monitor-1' },
    ],
  },
};
