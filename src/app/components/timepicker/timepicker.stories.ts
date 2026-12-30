import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { TimepickerComponent, type HourFormat } from './timepicker.component';

type TimepickerArgs = {
  model: string | null;
  hourFormat: HourFormat;
  step: number;
  min: string | null;
  max: string | null;
  showClear: boolean;
  disabled: boolean;
  invalid: boolean;
};

const meta: Meta<TimepickerArgs> = {
  title: 'Forms/TimePicker',
  component: TimepickerComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, TimepickerComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'A time field: the value is `"HH:mm"` (24 hours) or null, whatever is shown. Type "14:30", "1430" or "2:30 pm", or set the hours and the minutes in the panel. Keyboard: up / down step it by `step` minutes, Alt + down opens the panel; there, Tab goes from the hours to the minutes, up / down step them.',
      },
    },
  },
  argTypes: { hourFormat: { control: 'inline-radio', options: ['24', '12'] } },
  args: { model: '09:30', hourFormat: '24', step: 5, min: null, max: null, showClear: true, disabled: false, invalid: false },
  render: (args) => ({
    props: args,
    template: `
      <m-timepicker ariaLabel="Heure de retrait" [hourFormat]="hourFormat" [step]="step" [min]="min" [max]="max"
        [showClear]="showClear" [disabled]="disabled" [invalid]="invalid" [(ngModel)]="model" />
      <p style="margin-top:8px;font-size:13px;color:var(--m-surface-500)">value: {{ model }}</p>`,
  }),
};
export default meta;
type Story = StoryObj<TimepickerArgs>;

export const Playground: Story = {};
export const TwelveHours: Story = { args: { hourFormat: '12', model: '14:45' } };
/** Opening hours: from 08:00 to 18:30, every quarter of an hour. */
export const MinMax: Story = { args: { min: '08:00', max: '18:30', step: 15, model: null } };
export const Disabled: Story = { args: { disabled: true } };
