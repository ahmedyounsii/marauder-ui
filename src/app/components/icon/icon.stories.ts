import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { IconComponent, type IconSeverity, type IconSize } from './icon.component';

const SEVERITIES: IconSeverity[] = ['primary', 'secondary', 'success', 'info', 'warn', 'danger'];
const SIZES: IconSize[] = ['xs', 'sm', 'md', 'lg'];

type IconArgs = {
  icon: string;
  label: string;
  severity: IconSeverity;
  size: IconSize;
  rounded: boolean;
  dark: boolean;
};

const meta: Meta<IconArgs> = {
  title: 'Display/Icon',
  component: IconComponent,
  decorators: [moduleMetadata({ imports: [IconComponent] })],
  argTypes: {
    severity: { control: 'select', options: SEVERITIES },
    size: { control: 'inline-radio', options: SIZES },
  },
  args: {
    icon: 'mi mi-star',
    label: '',
    severity: 'primary',
    size: 'md',
    rounded: false,
    dark: false,
  },
  render: (args) => ({
    props: args,
    template: `<m-icon [icon]="icon" [label]="label" [severity]="severity" [size]="size" [rounded]="rounded" [dark]="dark" />`,
  }),
};
export default meta;
type Story = StoryObj<IconArgs>;

export const Playground: Story = {};

export const Severities: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { severities: SEVERITIES },
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        @for (severity of severities; track severity) { <m-icon icon="mi mi-star" [severity]="severity" /> }
      </div>`,
  }),
};

/** `dark` swaps the icon color and the background. */
export const Dark: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { severities: SEVERITIES },
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        @for (severity of severities; track severity) { <m-icon icon="mi mi-star" [severity]="severity" dark /> }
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
