import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { TextareaComponent } from './textarea.component';

type TextareaArgs = {
  value: string;
  placeholder: string;
  rows: number;
  autoresize: boolean;
  disabled: boolean;
  readonly: boolean;
  invalid: boolean;
  fluid: boolean;
};

const meta: Meta<TextareaArgs> = {
  title: 'Forms/Textarea',
  component: TextareaComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, TextareaComponent] })],
  args: {
    value: '',
    placeholder: 'Tell others what you think',
    rows: 3,
    autoresize: false,
    disabled: false,
    readonly: false,
    invalid: false,
    fluid: true,
  },
  render: (args) => ({
    props: args,
    template: `
      <label for="story-textarea" style="display:block;margin-bottom:6px;font-size:14px">Comment</label>
      <m-textarea inputId="story-textarea" [(value)]="value" [placeholder]="placeholder" [rows]="rows"
        [autoresize]="autoresize" [disabled]="disabled" [readonly]="readonly" [invalid]="invalid" [fluid]="fluid" />`,
  }),
};
export default meta;
type Story = StoryObj<TextareaArgs>;

export const Playground: Story = {};

/** Grows as you type. */
export const Autoresize: Story = {
  args: { autoresize: true, value: 'First line\nSecond line\nThird line\nFourth line' },
};

export const States: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:grid;gap:12px;max-width:320px">
        <m-textarea fluid [rows]="2" ariaLabel="Invalid" value="Too short" invalid />
        <m-textarea fluid [rows]="2" ariaLabel="Read only" value="Read only" readonly />
        <m-textarea fluid [rows]="2" ariaLabel="Disabled" value="Disabled" disabled />
      </div>`,
  }),
};

export const WithNgModel: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { text: 'Hello' },
    template: `
      <m-textarea fluid ariaLabel="Message" [maxlength]="200" [(ngModel)]="text" />
      <p style="margin-top:6px;font-size:13px">{{ text.length }} / 200</p>`,
  }),
};
