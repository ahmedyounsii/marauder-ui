import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ColorPickerComponent, type ColorPreset } from './color-picker.component';

type ColorPickerArgs = {
  value: string | null;
  alpha: boolean;
  presets: ColorPreset[];
  placeholder: string;
  showClear: boolean;
  disabled: boolean;
  invalid: boolean;
  fluid: boolean;
};

const PRESETS: ColorPreset[] = [
  { label: 'Red', value: '#ef4444' },
  { label: 'Orange', value: '#f97316' },
  { label: 'Yellow', value: '#eab308' },
  { label: 'Green', value: '#10b981' },
  { label: 'Blue', value: '#3b82f6' },
  { label: 'Violet', value: '#8b5cf6' },
  { label: 'Black', value: '#000000' },
];

const meta: Meta<ColorPickerArgs> = {
  title: 'Forms/ColorPicker',
  component: ColorPickerComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, ColorPickerComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'A color field: the value is `"#rrggbb"` or null. Type "#1e90ff", "abc" or "rgb(30, 144, 255)", or pick the color in the panel that the swatch opens. Works with `[(ngModel)]` / forms, or with `[(value)]`. The eyedropper shows only in the browsers that have one. Keyboard: Alt + down opens the panel; on the square, left / right change the saturation and up / down the brightness, by 10 with Shift.',
      },
    },
  },
  args: {
    value: '#1e90ff',
    alpha: false,
    presets: [],
    placeholder: '',
    showClear: false,
    disabled: false,
    invalid: false,
    fluid: false,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-color-picker [(value)]="value" [alpha]="alpha" [presets]="presets" [placeholder]="placeholder"
        [showClear]="showClear" [disabled]="disabled" [invalid]="invalid" [fluid]="fluid" />`,
  }),
};
export default meta;
type Story = StoryObj<ColorPickerArgs>;

export const Playground: Story = {};

/** `alpha` adds the opacity: the value is `"#rrggbbaa"` when the color is not opaque. */
export const Opacity: Story = { args: { alpha: true, value: '#1e90ff80' } };

/** `presets` are colors, or `{ label, value }` to give the screen readers a name. */
export const Presets: Story = { args: { presets: PRESETS, value: '#10b981' } };

export const Empty: Story = { args: { value: null } };
export const Clearable: Story = { args: { showClear: true } };
export const Invalid: Story = { args: { value: null, invalid: true } };
export const Disabled: Story = { args: { disabled: true } };

export const WithNgModel: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { model: '#8b5cf6', presets: PRESETS },
    template: `
      <m-color-picker showClear [presets]="presets" [(ngModel)]="model" />
      <p style="margin-top:12px">Value: {{ model ?? 'none' }}</p>`,
  }),
};
