import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';

type InputArgs = {
  label: string;
  placeholder: string;
  value: string;
  type: 'text' | 'email' | 'tel' | 'url';
  required: boolean;
  disabled: boolean;
  readonly: boolean;
  fluid: boolean;
};

const meta: Meta<InputArgs> = {
  title: 'Forms/Input',
  decorators: [moduleMetadata({ imports: [FormsModule] })],
  parameters: {
    docs: {
      description: {
        component:
          'Native `<input>` and `<textarea>` with the `m-input` class (`themes/inputs.scss`). `m-input-fluid`: full width. `m-input-autoresize`: a textarea growing with its content. `m-input-icon`: wrapper with an icon. The red border follows Angular forms (`ng-invalid ng-dirty`).',
      },
    },
  },
  argTypes: { type: { control: 'inline-radio', options: ['text', 'email', 'tel', 'url'] } },
  args: {
    label: 'Nom du design',
    placeholder: 'Nom du design...',
    value: '',
    type: 'text',
    required: false,
    disabled: false,
    readonly: false,
    fluid: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <label for="story-input" style="display:block;margin-bottom:6px;font-size:14px">{{ label }}</label>
      <input id="story-input" class="m-input" [class.m-input-fluid]="fluid" [type]="type"
        [placeholder]="placeholder" [(ngModel)]="value" [required]="required" [disabled]="disabled" [readonly]="readonly" />`,
  }),
};
export default meta;
type Story = StoryObj<InputArgs>;

export const Playground: Story = {};

export const States: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:grid;gap:12px;max-width:320px">
        <input class="m-input m-input-fluid" aria-label="Vide" placeholder="Vide" />
        <input class="m-input m-input-fluid" aria-label="Rempli" value="T-shirt vintage" />
        <input class="m-input m-input-fluid ng-invalid ng-dirty" aria-label="Invalide" aria-invalid="true" value="adresse@" />
        <input class="m-input m-input-fluid" aria-label="Lecture seule" value="Lecture seule" readonly />
        <input class="m-input m-input-fluid" aria-label="Désactivé" value="Désactivé" disabled />
      </div>`,
  }),
};

export const WithIcon: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <span class="m-input-icon">
        <i class="mi mi-mail" aria-hidden="true"></i>
        <input class="m-input" type="email" aria-label="E-mail" placeholder="vous@exemple.com" />
      </span>`,
  }),
};

export const Textarea: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <textarea class="m-input m-input-fluid" rows="3" aria-label="Commentaire" placeholder="Dites aux autres ce que vous en pensez"></textarea>
      <textarea class="m-input m-input-fluid m-input-autoresize" style="margin-top:12px" aria-label="Description" placeholder="S'agrandit avec son contenu"></textarea>`,
  }),
};
