import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { InputChipsComponent } from './input-chips.component';

type InputChipsArgs = {
  model: string[];
  placeholder: string;
  max: number;
  allowDuplicates: boolean;
  addOnBlur: boolean;
  disabled: boolean;
  invalid: boolean;
  fluid: boolean;
};

const meta: Meta<InputChipsArgs> = {
  title: 'Forms/InputChips',
  component: InputChipsComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, InputChipsComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Several texts in a field. Enter, a comma or a semicolon adds what is typed, and a pasted list is split. Backspace in the empty field removes the last one. The left arrow goes to the chips, and Delete removes the focused one.',
      },
    },
  },
  args: {
    model: ['summer', 'cotton'],
    placeholder: 'Add a tag',
    max: 0,
    allowDuplicates: false,
    addOnBlur: true,
    disabled: false,
    invalid: false,
    fluid: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-input-chips style="--m-input-chips-width:340px" ariaLabel="Tags" [placeholder]="placeholder" [max]="max"
        [allowDuplicates]="allowDuplicates" [addOnBlur]="addOnBlur" [disabled]="disabled" [invalid]="invalid"
        [fluid]="fluid" [(ngModel)]="model" />`,
  }),
};
export default meta;
type Story = StoryObj<InputChipsArgs>;

export const Playground: Story = {};
export const Empty: Story = { args: { model: [] } };
export const Disabled: Story = { args: { disabled: true } };
/** `accept` keeps in the field what is not an email. */
export const Emails: Story = {
  args: { model: ['amy@example.com'] },
  render: (args) => ({
    props: { ...args, isEmail: (text: string) => /^\S+@\S+\.\S+$/.test(text) },
    template: `
      <m-input-chips fluid ariaLabel="Guests" placeholder="Emails" [accept]="isEmail" [(ngModel)]="model">
        <ng-template #chip let-email><i class="mi mi-mail" aria-hidden="true"></i> {{ email }}</ng-template>
      </m-input-chips>`,
  }),
};
