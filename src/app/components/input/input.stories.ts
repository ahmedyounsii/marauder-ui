import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { InputComponent, type InputType } from './input.component';

type InputArgs = {
  value: string;
  type: InputType;
  placeholder: string;
  icon: string;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  invalid: boolean;
  fluid: boolean;
};

const meta: Meta<InputArgs> = {
  title: 'Forms/Input',
  component: InputComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, InputComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Text field working with `[(ngModel)]` / forms, or alone with `[(value)]`. Numbers: `m-input-number`. Passwords: `m-password`. Several lines: `m-textarea`.',
      },
    },
  },
  argTypes: {
    type: { control: 'inline-radio', options: ['text', 'email', 'tel', 'url', 'search'] },
  },
  args: {
    value: '',
    type: 'text',
    placeholder: 'Nom du design...',
    icon: '',
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
    fluid: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <label for="story-input" style="display:block;margin-bottom:6px;font-size:14px">Nom du design</label>
      <m-input inputId="story-input" [(value)]="value" [type]="type" [placeholder]="placeholder" [icon]="icon"
        [disabled]="disabled" [readonly]="readonly" [required]="required" [invalid]="invalid" [fluid]="fluid" />`,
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
        <m-input fluid ariaLabel="Vide" placeholder="Vide" />
        <m-input fluid ariaLabel="Rempli" value="T-shirt vintage" />
        <m-input fluid ariaLabel="Invalide" value="adresse@" invalid />
        <m-input fluid ariaLabel="Lecture seule" value="Lecture seule" readonly />
        <m-input fluid ariaLabel="Désactivé" value="Désactivé" disabled />
      </div>`,
  }),
};

export const WithIcon: Story = { args: { type: 'email', icon: 'mi mi-mail', placeholder: 'vous@exemple.com' } };

/** Clear the field or type a wrong address: the border follows the Angular validators. */
export const Validation: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { email: 'vous@exemple.com' },
    template: `
      <label for="story-email" style="display:block;margin-bottom:6px;font-size:14px">E-mail</label>
      <m-input #field="ngModel" inputId="story-email" type="email" required email describedBy="story-email-error"
        [invalid]="!!field.invalid && !!field.dirty" [(ngModel)]="email" />
      <p id="story-email-error" role="status" style="margin-top:6px;font-size:13px;color:var(--m-red-600)">
        {{ field.invalid && field.dirty ? 'Entrez une adresse e-mail valide.' : '' }}
      </p>`,
  }),
};
