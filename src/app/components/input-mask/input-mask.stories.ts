import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { InputMaskComponent } from './input-mask.component';

type InputMaskArgs = {
  value: string;
  mask: string;
  unmask: boolean;
  slotChar: string;
  placeholder: string;
  icon: string;
  disabled: boolean;
  readonly: boolean;
  invalid: boolean;
  fluid: boolean;
};

const meta: Meta<InputMaskArgs> = {
  title: 'Forms/InputMask',
  component: InputMaskComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, InputMaskComponent] })],
  parameters: {
    docs: {
      description: {
        component: `Text field with a fixed format. In \`mask\`:

- \`9\`: a digit
- \`a\`: a letter, \`A\`: a letter put in upper case
- \`*\`: a letter or a digit
- \`?\`: what follows is optional
- \`\\\`: keeps the next character as it is

The value stays empty until the mask is complete. Works with \`[(ngModel)]\` / forms, with a \`mask\` error while it is not complete, or with \`[(value)]\`. The mask checks the format only, not that a date exists: use \`m-datepicker\` for dates to pick, and \`m-phone-input\` for international phone numbers.`,
      },
    },
  },
  args: {
    value: '',
    mask: '99/99/9999',
    unmask: false,
    slotChar: '_',
    placeholder: '',
    icon: '',
    disabled: false,
    readonly: false,
    invalid: false,
    fluid: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <label for="story-mask" style="display:block;margin-bottom:6px;font-size:14px">Date of birth</label>
      <m-input-mask inputId="story-mask" [(value)]="value" [mask]="mask" [unmask]="unmask" [slotChar]="slotChar"
        [placeholder]="placeholder" [icon]="icon" [disabled]="disabled" [readonly]="readonly" [invalid]="invalid"
        [fluid]="fluid" />
      <p style="margin-top:6px;font-size:13px">Value: {{ value || 'empty' }}</p>`,
  }),
};
export default meta;
type Story = StoryObj<InputMaskArgs>;

export const Playground: Story = {};

export const Masks: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: {
      masks: [
        { label: 'Phone', mask: '+216 99 999 999', icon: 'mi mi-phone-1' },
        { label: 'Bank card', mask: '9999 9999 9999 9999', icon: 'mi mi-card-1' },
        { label: 'Time', mask: '99:99', icon: '' },
        { label: 'Reference (upper case)', mask: 'AA-9999', icon: '' },
        { label: 'Postal code, optional end', mask: '99999?-9999', icon: '' },
      ],
    },
    template: `
      <div style="display:grid;gap:16px;max-width:320px">
        @for (item of masks; track item.mask) {
          <div>
            <label [attr.for]="'mask-' + $index" style="display:block;margin-bottom:6px;font-size:14px">{{ item.label }}</label>
            <m-input-mask fluid [inputId]="'mask-' + $index" [mask]="item.mask" [icon]="item.icon" />
          </div>
        }
      </div>`,
  }),
};

/** `unmask`: the value has only the typed characters. */
export const Unmask: Story = { args: { value: '31122026', unmask: true } };

export const States: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:grid;gap:12px;max-width:320px">
        <m-input-mask fluid ariaLabel="Empty" mask="99/99/9999" />
        <m-input-mask fluid ariaLabel="Filled" mask="99/99/9999" value="31/12/2026" />
        <m-input-mask fluid ariaLabel="Invalid" mask="99/99/9999" value="99/99/2026" invalid />
        <m-input-mask fluid ariaLabel="Read only" mask="99/99/9999" value="31/12/2026" readonly />
        <m-input-mask fluid ariaLabel="Disabled" mask="99/99/9999" value="31/12/2026" disabled />
      </div>`,
  }),
};

/** Leave the field before the end: the form control has a `mask` error. */
export const Validation: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { reference: '' },
    template: `
      <label for="story-reference" style="display:block;margin-bottom:6px;font-size:14px">Reference</label>
      <m-input-mask #field="ngModel" inputId="story-reference" mask="AA-9999" required
        describedBy="story-reference-error" [(ngModel)]="reference" />
      <p id="story-reference-error" role="status" style="margin-top:6px;font-size:13px;color:var(--m-red-600)">
        {{ !field.touched ? '' : field.hasError('mask') ? 'Incomplete reference: 2 letters and 4 digits.' : field.hasError('required') ? 'Enter a reference.' : '' }}
      </p>`,
  }),
};
