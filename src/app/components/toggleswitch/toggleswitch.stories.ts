import type { Meta, StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { ToggleSwitchComponent } from './toggleswitch.component';

const meta: Meta<ToggleSwitchComponent> = {
  title: 'Forms/ToggleSwitch',
  component: ToggleSwitchComponent,
  args: { checked: false, disabled: false, checkedChange: fn() as never },
  render: (args) => ({
    props: args,
    template: `
      <label style="display:inline-flex;align-items:center;gap:10px;cursor:pointer">
        <m-toggleswitch [checked]="checked" [disabled]="disabled"
          (checkedChange)="checked = $event; checkedChange($event)" />
        Rendre le design public
      </label>`,
  }),
};
export default meta;
type Story = StoryObj<ToggleSwitchComponent>;

export const Playground: Story = {};
export const On: Story = { args: { checked: true } };
export const Disabled: Story = { args: { checked: true, disabled: true } };
