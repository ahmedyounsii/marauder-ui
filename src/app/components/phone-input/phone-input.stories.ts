import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { PhoneInputComponent } from './phone-input.component';

type PhoneInputArgs = {
  value: string | null;
  country: string;
  placeholder: string;
  disabled: boolean;
  invalid: boolean;
  fluid: boolean;
};

const meta: Meta<PhoneInputArgs> = {
  title: 'Forms/PhoneInput',
  component: PhoneInputComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, PhoneInputComponent] })],
  args: {
    value: null,
    country: 'tn',
    placeholder: '',
    disabled: false,
    invalid: false,
    fluid: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-phone-input [(value)]="value" [(country)]="country" [placeholder]="placeholder"
        [disabled]="disabled" [invalid]="invalid" [fluid]="fluid" />`,
  }),
};
export default meta;
type Story = StoryObj<PhoneInputArgs>;

export const Playground: Story = {};

/** Pick a country, or type a number that starts with its dial code. */
export const NoCountry: Story = { args: { country: '' } };

export const WithNumber: Story = { args: { value: '+21620123456', country: '' } };
export const Invalid: Story = { args: { value: '+2162012', invalid: true } };
export const Disabled: Story = { args: { value: '+21620123456', disabled: true } };

/** `codes` limits the list. */
export const SomeCountries: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { codes: ['tn', 'dz', 'ma', 'ly', 'mr'] },
    template: `<m-phone-input country="tn" [codes]="codes" />`,
  }),
};

/** The form has a `phone` error until the number is complete. The field turns red once left. */
export const WithNgModel: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { number: '+33612345678' },
    template: `
      <m-phone-input [(ngModel)]="number" #field="ngModel" />
      <p style="margin-top:12px">Valeur : {{ number ?? 'aucune' }} ({{ field.valid ? 'valide' : 'incomplet' }})</p>`,
  }),
};
