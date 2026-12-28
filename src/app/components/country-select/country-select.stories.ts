import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { CountrySelectComponent } from './country-select.component';

type CountrySelectArgs = {
  value: string | null;
  placeholder: string;
  disabled: boolean;
  fluid: boolean;
};

const meta: Meta<CountrySelectArgs> = {
  title: 'Forms/CountrySelect',
  component: CountrySelectComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, CountrySelectComponent] })],
  args: { value: null, placeholder: '', disabled: false, fluid: false },
  render: (args) => ({
    props: args,
    template: `
      <m-country-select [(value)]="value" [placeholder]="placeholder"
        [disabled]="disabled" [fluid]="fluid" />`,
  }),
};
export default meta;
type Story = StoryObj<CountrySelectArgs>;

export const Playground: Story = {};
export const Selected: Story = { args: { value: 'tn' } };
export const Disabled: Story = { args: { value: 'tn', disabled: true } };

/** `codes` limits the list. */
export const SomeCountries: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { codes: ['tn', 'dz', 'ma', 'ly', 'mr'] },
    template: `<m-country-select value="tn" [codes]="codes" />`,
  }),
};

export const WithNgModel: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { country: 'fr' },
    template: `
      <m-country-select [(ngModel)]="country" />
      <p style="margin-top:12px">Valeur : {{ country ?? 'aucune' }}</p>`,
  }),
};
