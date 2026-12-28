import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { IconComponent, type IconSize, type IconVariant } from './icon.component';

const VARIANTS: IconVariant[] = [
  'soft', 'primary', 'neutral', 'outlined', 'success', 'info', 'warning', 'danger', 'help',
];
const SIZES: IconSize[] = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];

type IconArgs = { icon: string; label: string; variant: IconVariant; size: IconSize; rounded: boolean };

const meta: Meta<IconArgs> = {
  title: 'Display/Icon',
  component: IconComponent,
  decorators: [moduleMetadata({ imports: [IconComponent] })],
  argTypes: {
    variant: { control: 'select', options: VARIANTS },
    size: { control: 'inline-radio', options: SIZES },
  },
  args: { icon: 'mi mi-star', label: '', variant: 'soft', size: 'lg', rounded: false },
  render: (args) => ({
    props: args,
    template: `<m-icon [icon]="icon" [label]="label" [variant]="variant" [size]="size" [rounded]="rounded" />`,
  }),
};
export default meta;
type Story = StoryObj<IconArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { variants: VARIANTS },
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        @for (variant of variants; track variant) { <m-icon icon="mi mi-star" [variant]="variant" /> }
      </div>`,
  }),
};

export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { sizes: SIZES },
    template: `
      <div style="display:flex;align-items:center;gap:10px">
        @for (size of sizes; track size) { <m-icon icon="mi mi-star" [size]="size" /> }
      </div>`,
  }),
};
