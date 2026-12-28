import type { Meta, StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { CheckboxComponent } from './checkbox.component';

const meta: Meta<CheckboxComponent> = {
  title: 'Forms/Checkbox',
  component: CheckboxComponent,
  args: {
    checked: false,
    indeterminate: false,
    disabled: false,
    checkedChange: fn() as never,
  },
  render: (args) => ({
    props: args,
    template: `
      <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer">
        <m-checkbox [checked]="checked" [indeterminate]="indeterminate" [disabled]="disabled"
          (checkedChange)="checked = $event; checkedChange($event)" />
        J'accepte les conditions de vente
      </label>`,
  }),
};
export default meta;
type Story = StoryObj<CheckboxComponent>;

export const Playground: Story = {};
export const Checked: Story = { args: { checked: true } };
export const Indeterminate: Story = { args: { indeterminate: true } };
export const Disabled: Story = { args: { checked: true, disabled: true } };
