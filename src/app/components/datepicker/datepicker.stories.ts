import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { DatepickerComponent, type DatepickerValue } from './datepicker.component';

type DatepickerArgs = {
  value: DatepickerValue;
  range: boolean;
  format: string;
  placeholder: string;
  disabled: boolean;
  invalid: boolean;
  fluid: boolean;
};

const meta: Meta<DatepickerArgs> = {
  title: 'Forms/Datepicker',
  component: DatepickerComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, DatepickerComponent] })],
  argTypes: { value: { control: 'text' } },
  args: {
    value: null,
    range: false,
    format: '',
    placeholder: '',
    disabled: false,
    invalid: false,
    fluid: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-datepicker [(value)]="value" [range]="range" [format]="format" [placeholder]="placeholder" [disabled]="disabled" [invalid]="invalid"
        [fluid]="fluid" />`,
  }),
};
export default meta;
type Story = StoryObj<DatepickerArgs>;

export const Playground: Story = {};
export const Selected: Story = { args: { value: '2026-12-29' } };
export const Disabled: Story = { args: { value: '2026-12-29', disabled: true } };

/** `range`: a first and a last day. The value is `[first, last]`. */
export const Range: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { stay: ['2026-12-22', '2027-01-04'] },
    template: `
      <m-datepicker range dataType="string" [(ngModel)]="stay" />
      <p style="margin-top:12px;font-size:14px">Value: {{ stay ? stay.join(' to ') : 'none' }}</p>`,
  }),
};

/** `format`: the order and the separators, in numbers. The mask and the placeholder follow it. */
export const Format: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { formats: ['dd/MM/yyyy', 'yyyy-MM-dd', 'dd.MM.yyyy', 'MM/dd/yyyy'] },
    template: `
      <div style="display:grid;gap:12px;justify-items:start">
        @for (format of formats; track format) {
          <label style="display:flex;align-items:center;gap:12px;font-size:14px">
            <span style="width:96px">{{ format }}</span>
            <m-datepicker value="2026-12-29" [format]="format" />
          </label>
        }
      </div>`,
  }),
};

/** `min` and `max`, and `disabledDays`: here no Saturday or Sunday. */
export const MinMax: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `<m-datepicker value="2026-12-16" min="2026-12-07" max="2027-01-20" [disabledDays]="[0, 6]" />`,
  }),
};

/** `locale` changes the order of the date and the first day of the week. */
export const Locales: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { locales: ['fr', 'en-US', 'en-GB', 'de'] },
    template: `
      <div style="display:grid;gap:12px;justify-items:start">
        @for (code of locales; track code) {
          <label style="display:flex;align-items:center;gap:12px;font-size:14px">
            <span style="width:48px">{{ code }}</span>
            <m-datepicker value="2026-12-29" [locale]="code" />
          </label>
        }
      </div>`,
  }),
};

/** With `dataType="string"` the value is a text, easy to send to a server. */
export const WithNgModel: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { delivery: '2026-12-29' },
    template: `
      <m-datepicker dataType="string" min="2026-12-01" [(ngModel)]="delivery" #control="ngModel"
        [invalid]="!!control.invalid && !!control.touched" />
      <p style="margin-top:12px;font-size:14px">
        Value: {{ delivery ?? 'none' }} ({{ control.errors?.['date'] ? 'not a date' : control.errors?.['dateRange'] ? 'out of range' : 'valid' }})
      </p>`,
  }),
};

/** `showTime`: the value has its time, here `2026-12-29T14:30`. */
export const WithTime: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { meeting: '2026-12-29T14:30' },
    template: `
      <m-datepicker showTime dataType="string" defaultTime="09:00" ariaLabel="Meeting" [(ngModel)]="meeting" />
      <p style="margin-top:12px;font-size:14px">Value: {{ meeting ?? 'none' }}</p>`,
  }),
};

/** `multiple`: each click adds a day, or takes it out. */
export const Multiple: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { daysOff: ['2026-12-24', '2026-12-29'] },
    template: `
      <m-datepicker multiple dataType="string" ariaLabel="Days off" style="--m-datepicker-width:320px" [(ngModel)]="daysOff" />`,
  }),
};
