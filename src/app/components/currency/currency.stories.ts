import { Component, computed, inject } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LanguageService } from '../../services/language.service';
import { currencyOptions } from './currencies';
import { CurrencyComponent, type CurrencySize } from './currency.component';

const SIZES: CurrencySize[] = ['xs', 'sm', 'md', 'lg'];

@Component({
  selector: 'story-currency-list',
  imports: [CurrencyComponent],
  template: `
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px">
      @for (currency of currencies(); track currency.code) {
        <m-currency [code]="currency.code" showCode />
      }
    </div>
  `,
})
class CurrencyListStory {
  private readonly language = inject(LanguageService);
  protected readonly currencies = computed(() => currencyOptions(this.language.current()));
}

type CurrencyArgs = { code: string; name: string; size: CurrencySize; showCode: boolean; iconOnly: boolean };

const meta: Meta<CurrencyArgs> = {
  title: 'Display/Currency',
  component: CurrencyComponent,
  decorators: [
    moduleMetadata({ imports: [CurrencyComponent, CurrencyListStory] }),
  ],
  argTypes: { size: { control: 'inline-radio', options: SIZES } },
  args: { code: 'TND', name: '', size: 'md', showCode: false, iconOnly: false },
  render: (args) => ({
    props: args,
    template: `<m-currency [code]="code" [name]="name" [size]="size" [showCode]="showCode" [iconOnly]="iconOnly" />`,
  }),
};
export default meta;
type Story = StoryObj<CurrencyArgs>;

export const Playground: Story = {};

export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { sizes: SIZES },
    template: `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:20px">
        @for (size of sizes; track size) { <m-currency code="TND" [size]="size" /> }
      </div>`,
  }),
};

/** The name is shown on hover and read by screen readers. */
export const IconOnly: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;gap:10px">
        <m-currency code="TND" iconOnly /><m-currency code="EUR" iconOnly /><m-currency code="JPY" iconOnly />
      </div>`,
  }),
};

export const AllCurrencies: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({ template: '<story-currency-list />' }),
};
