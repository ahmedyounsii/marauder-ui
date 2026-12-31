import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LanguageService } from '../../services/language.service';
import { SelectComponent } from '../select/select.component';
import { countryOptions } from './countries';
import { CountryComponent, type CountrySize } from './country.component';

const SIZES: CountrySize[] = ['xs', 'sm', 'md', 'lg'];

@Component({
  selector: 'story-country-select',
  imports: [FormsModule, SelectComponent, CountryComponent],
  template: `
    <m-select style="width:280px" [options]="countries()" optionLabel="name" optionValue="code" [filter]="true" ariaLabel="Country"
      placeholder="Choose a country" [(ngModel)]="country">
      <ng-template #item let-option><m-country [code]="option.code" /></ng-template>
      <ng-template #selectedItem let-option><m-country [code]="option.code" /></ng-template>
    </m-select>
  `,
})
class CountrySelectStory {
  private readonly language = inject(LanguageService);
  protected readonly countries = computed(() => countryOptions(this.language.current()));
  protected country = 'tn';
}

@Component({
  selector: 'story-country-list',
  imports: [CountryComponent],
  template: `
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px">
      @for (country of countries(); track country.code) {
        <m-country [code]="country.code" />
      }
    </div>
  `,
})
class CountryListStory {
  private readonly language = inject(LanguageService);
  protected readonly countries = computed(() => countryOptions(this.language.current()));
}

type CountryArgs = { code: string; name: string; size: CountrySize; flagOnly: boolean };

const meta: Meta<CountryArgs> = {
  title: 'Display/Country',
  component: CountryComponent,
  decorators: [
    moduleMetadata({ imports: [CountryComponent, CountryListStory, CountrySelectStory] }),
  ],
  argTypes: { size: { control: 'inline-radio', options: SIZES } },
  args: { code: 'tn', name: '', size: 'md', flagOnly: false },
  render: (args) => ({
    props: args,
    template: `<m-country [code]="code" [name]="name" [size]="size" [flagOnly]="flagOnly" />`,
  }),
};
export default meta;
type Story = StoryObj<CountryArgs>;

export const Playground: Story = {};

export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { sizes: SIZES },
    template: `
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:20px">
        @for (size of sizes; track size) { <m-country code="tn" [size]="size" /> }
      </div>`,
  }),
};

/** The name is shown on hover and read by screen readers. */
export const FlagOnly: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;gap:10px">
        <m-country code="tn" flagOnly /><m-country code="fr" flagOnly /><m-country code="jp" flagOnly />
      </div>`,
  }),
};

/** Inside the templates of `m-select`, with `countryOptions()` for the list. */
export const InSelect: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({ template: '<story-country-select />' }),
};

export const AllCountries: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({ template: '<story-country-list />' }),
};
