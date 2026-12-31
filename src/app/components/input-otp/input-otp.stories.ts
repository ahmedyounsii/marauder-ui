import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { InputOtpComponent, type OtpCharacters } from './input-otp.component';

type InputOtpArgs = {
  value: string;
  length: number;
  characters: OtpCharacters;
  masked: boolean;
  disabled: boolean;
  readonly: boolean;
  invalid: boolean;
  fluid: boolean;
};

const meta: Meta<InputOtpArgs> = {
  title: 'Forms/InputOtp',
  component: InputOtpComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, InputOtpComponent] })],
  parameters: {
    docs: {
      description: {
        component: `One-time code, one character per cell. A pasted code fills all the cells, and so does the one that a phone suggests from a text message.

The value stays empty until every cell is filled, then \`(completed)\` gives the code. Works with \`[(ngModel)]\` / forms, with a \`mask\` error while it is not complete, or with \`[(value)]\`.

Keyboard: Backspace clears the cell, then the one before. The left and right arrows, Home and End move between the cells.`,
      },
    },
  },
  argTypes: {
    characters: { control: 'inline-radio', options: ['digits', 'alphanumeric'] },
  },
  args: {
    value: '',
    length: 6,
    characters: 'digits',
    masked: false,
    disabled: false,
    readonly: false,
    invalid: false,
    fluid: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <label for="story-otp" style="display:block;margin-bottom:6px;font-size:14px">Verification code</label>
      <m-input-otp inputId="story-otp" [(value)]="value" [length]="length" [characters]="characters"
        [masked]="masked" [disabled]="disabled" [readonly]="readonly" [invalid]="invalid" [fluid]="fluid" />
      <p style="margin-top:6px;font-size:13px">Value: {{ value || 'empty' }}</p>`,
  }),
};
export default meta;
type Story = StoryObj<InputOtpArgs>;

export const Playground: Story = {};

/** `masked`: dots instead of the characters, e.g. for a PIN. `--m-input-otp-dot-size` sets their size. */
export const Masked: Story = { args: { value: '1234', length: 4, masked: true } };

/** Letters and digits, kept as they are typed. */
export const Alphanumeric: Story = {
  args: { value: 'A1b2C', length: 5, characters: 'alphanumeric' },
};

export const States: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:grid;gap:12px;justify-items:start">
        <m-input-otp ariaLabel="Empty" />
        <m-input-otp ariaLabel="Filled" value="123456" />
        <m-input-otp ariaLabel="Invalid" value="123456" invalid />
        <m-input-otp ariaLabel="Read only" value="123456" readonly />
        <m-input-otp ariaLabel="Disabled" value="123456" disabled />
        <m-input-otp ariaLabel="Masked" value="1234" masked />
        <m-input-otp ariaLabel="Masked, read only" value="123456" masked readonly />
        <m-input-otp ariaLabel="Masked, disabled" value="123456" masked disabled />
      </div>`,
  }),
};

/** `--m-input-otp-size` and `--m-input-otp-gap` set the cells. */
export const Size: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `<m-input-otp value="123456"
      style="--m-input-otp-size:52px;--m-input-otp-gap:12px;--m-input-otp-font-size:22px" />`,
  }),
};

/** `(completed)` checks the code at once. Here the right one is 123456. */
export const Completed: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { code: '', checked: '' },
    template: `
      <label for="story-otp-check" style="display:block;margin-bottom:6px;font-size:14px">Code received by email</label>
      <m-input-otp inputId="story-otp-check" describedBy="story-otp-status" [(ngModel)]="code"
        [invalid]="!!code && code === checked && code !== '123456'" (completed)="checked = $event" />
      <p id="story-otp-status" role="status" style="margin-top:6px;font-size:13px">
        {{ !code || code !== checked ? '' : code === '123456' ? 'The code is right.' : 'This code is wrong.' }}
      </p>`,
  }),
};
