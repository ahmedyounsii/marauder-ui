import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { RadioComponent } from './radio.component';

type RadioArgs = { checked: boolean; disabled: boolean };

const LABEL = 'display:inline-flex;align-items:center;gap:8px;font-size:14px;cursor:pointer';

const meta: Meta<RadioArgs> = {
  title: 'Forms/Radio',
  component: RadioComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, RadioComponent] })],
  args: { checked: false, disabled: false },
  render: (args) => ({
    props: args,
    template: `
      <label style="${LABEL}">
        <m-radio [(checked)]="checked" [disabled]="disabled" /> Livraison à domicile
      </label>`,
  }),
};
export default meta;
type Story = StoryObj<RadioArgs>;

export const Playground: Story = {};
export const Checked: Story = { args: { checked: true } };
export const Disabled: Story = { args: { checked: true, disabled: true } };

/** The radios with the same `name` and `ngModel` are a group: it holds the `value` of the picked one. */
export const Group: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { size: 'm', sizes: ['s', 'm', 'l', 'xl'] },
    template: `
      <div role="radiogroup" aria-label="Taille" style="display:flex;gap:20px">
        @for (option of sizes; track option) {
          <label style="${LABEL}">
            <m-radio name="size" [value]="option" [(ngModel)]="size" [disabled]="option === 'xl'" />
            {{ option.toUpperCase() }}
          </label>
        }
      </div>
      <p style="margin-top:12px;font-size:14px">Taille : {{ size }}</p>`,
  }),
};
