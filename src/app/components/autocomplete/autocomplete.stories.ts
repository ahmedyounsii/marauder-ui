import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { AutocompleteComponent } from './autocomplete.component';

const CITIES = [
  'Tunis', 'Sfax', 'Sousse', 'Kairouan', 'Bizerte', 'Gabès', 'Ariana', 'Gafsa', 'Monastir', 'Ben Arous',
  'Kasserine', 'Médenine', 'Nabeul', 'Tataouine', 'Béja', 'Jendouba', 'Mahdia', 'Sidi Bouzid', 'Tozeur', 'Kébili',
];
const PEOPLE = [
  { id: 1, name: 'Amira Ben Salah', email: 'amira@example.com' },
  { id: 2, name: 'Karim Haddad', email: 'karim@example.com' },
  { id: 3, name: 'Leila Trabelsi', email: 'leila@example.com' },
  { id: 4, name: 'Youssef Gharbi', email: 'youssef@example.com' },
];

type AutocompleteArgs = {
  model: unknown;
  placeholder: string;
  forceSelection: boolean;
  minLength: number;
  disabled: boolean;
  invalid: boolean;
};

const meta: Meta<AutocompleteArgs> = {
  title: 'Forms/Autocomplete',
  component: AutocompleteComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, AutocompleteComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'A text field that suggests options while typing. The value is the picked option, or the typed text unless `forceSelection`. From a server: `[filter]="false"`, load on `(search)`, set `[options]` and `[loading]`. Keyboard: down / up move in the list, Enter picks, Escape closes then empties the field.',
      },
    },
  },
  args: { model: null, placeholder: 'Ville', forceSelection: false, minLength: 1, disabled: false, invalid: false },
  render: (args) => ({
    props: { ...args, options: CITIES },
    template: `
      <m-autocomplete ariaLabel="Ville de livraison" [options]="options" [placeholder]="placeholder"
        [forceSelection]="forceSelection" [minLength]="minLength" [disabled]="disabled" [invalid]="invalid" [(ngModel)]="model" />
      <p style="margin-top:8px;font-size:13px;color:var(--m-surface-500)">value: {{ model }}</p>`,
  }),
};
export default meta;
type Story = StoryObj<AutocompleteArgs>;

export const Playground: Story = {};
/** Only a city of the list: anything else goes away when leaving the field. */
export const ForceSelection: Story = { args: { forceSelection: true } };

export const Objects: Story = {
  args: { placeholder: 'Client', forceSelection: true },
  render: (args) => ({
    props: { ...args, options: PEOPLE },
    template: `
      <m-autocomplete ariaLabel="Client" [options]="options" optionLabel="name" icon="mi mi-user-1"
        [placeholder]="placeholder" [forceSelection]="forceSelection" [(ngModel)]="model">
        <ng-template #item let-person>
          <span style="display:flex;flex-direction:column">
            <span>{{ person.name }}</span>
            <small style="color:var(--m-surface-500)">{{ person.email }}</small>
          </span>
        </ng-template>
      </m-autocomplete>
      <p style="margin-top:8px;font-size:13px;color:var(--m-surface-500)">value: {{ model?.id }}</p>`,
  }),
};

/** Options from a server: (search) after a pause in the typing, [loading] meanwhile. */
export const Server: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: {
      model: null,
      options: [] as string[],
      loading: false,
      search(this: { options: string[]; loading: boolean }, text: string) {
        this.loading = true;
        setTimeout(() => {
          const query = text.toLowerCase();
          this.options = CITIES.filter((city) => city.toLowerCase().includes(query));
          this.loading = false;
        }, 700);
      },
    },
    template: `
      <m-autocomplete ariaLabel="Ville" placeholder="Ville" [filter]="false" [options]="options" [loading]="loading"
        (search)="search($event)" [(ngModel)]="model" />`,
  }),
};
