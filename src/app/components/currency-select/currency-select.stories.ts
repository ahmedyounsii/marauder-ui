import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { CurrencySelectComponent } from './currency-select.component';

type CurrencySelectArgs = {
  value: string | null;
  placeholder: string;
  disabled: boolean;
  fluid: boolean;
};

const meta: Meta<CurrencySelectArgs> = {
  title: 'Forms/CurrencySelect',
  component: CurrencySelectComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, CurrencySelectComponent] })],
  args: { value: null, placeholder: '', disabled: false, fluid: false },
  render: (args) => ({
    props: args,
    template: `
      <m-currency-select [(value)]="value" [placeholder]="placeholder"
        [disabled]="disabled" [fluid]="fluid" />`,
  }),
};
export default meta;
type Story = StoryObj<CurrencySelectArgs>;

export const Playground: Story = {};
export const Selected: Story = { args: { value: 'TND' } };
export const Disabled: Story = { args: { value: 'TND', disabled: true } };

/** `codes` limits the list. */
export const SomeCurrencies: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { codes: ['TND', 'EUR', 'USD', 'GBP'] },
    template: `<m-currency-select value="TND" [codes]="codes" />`,
  }),
};

export const WithNgModel: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { currency: 'EUR' },
    template: `
      <m-currency-select [(ngModel)]="currency" />
      <p style="margin-top:12px">Valeur : {{ currency ?? 'aucune' }}</p>`,
  }),
};
