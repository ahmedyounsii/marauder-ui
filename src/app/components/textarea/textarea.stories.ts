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
    placeholder: 'Dites aux autres ce que vous en pensez',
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
      <label for="story-textarea" style="display:block;margin-bottom:6px;font-size:14px">Commentaire</label>
      <m-textarea inputId="story-textarea" [(value)]="value" [placeholder]="placeholder" [rows]="rows"
        [autoresize]="autoresize" [disabled]="disabled" [readonly]="readonly" [invalid]="invalid" [fluid]="fluid" />`,
  }),
};
export default meta;
type Story = StoryObj<TextareaArgs>;

export const Playground: Story = {};

/** Grows as you type. */
export const Autoresize: Story = {
  args: { autoresize: true, value: 'Première ligne\nDeuxième ligne\nTroisième ligne\nQuatrième ligne' },
};

export const States: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:grid;gap:12px;max-width:320px">
        <m-textarea fluid [rows]="2" ariaLabel="Invalide" value="Trop court" invalid />
        <m-textarea fluid [rows]="2" ariaLabel="Lecture seule" value="Lecture seule" readonly />
        <m-textarea fluid [rows]="2" ariaLabel="Désactivé" value="Désactivé" disabled />
      </div>`,
  }),
};

export const WithNgModel: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { text: 'Bonjour' },
    template: `
      <m-textarea fluid ariaLabel="Message" [maxlength]="200" [(ngModel)]="text" />
      <p style="margin-top:6px;font-size:13px">{{ text.length }} / 200</p>`,
  }),
};
