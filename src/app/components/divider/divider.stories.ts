import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { DividerComponent } from './divider.component';

const meta: Meta<DividerComponent> = {
  title: 'Display/Divider',
  component: DividerComponent,
  decorators: [moduleMetadata({ imports: [DividerComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Line between two contents, horizontal or vertical. `size` is its thickness and `width` its length, both any CSS length. A vertical divider goes in a flex row and takes its height.',
      },
    },
  },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    color: { control: 'text' },
    size: { control: 'text' },
    width: { control: 'text' },
  },
  args: { orientation: 'horizontal', color: 'var(--m-surface-200)', size: '1px' },
};
export default meta;
type Story = StoryObj<DividerComponent>;

export const Playground: Story = {};

/** `color` takes any CSS color; the `--m-*` ones follow the dark mode. */
export const Color: Story = { args: { color: 'var(--m-primary-500)' } };

export const Size: Story = { args: { size: '4px' } };

export const Width: Story = { args: { width: '200px' } };

/** In a flex row. `width` gives it another length, centered in the row. */
export const Vertical: Story = {
  args: { orientation: 'vertical' },
  render: (args) => ({
    props: args,
    template: `
      <div style="display:flex;gap:16px;height:48px;align-items:center">
        <span>Orders</span>
        <m-divider [orientation]="orientation" [color]="color" [size]="size" [width]="width" />
        <span>Customers</span>
        <m-divider [orientation]="orientation" [color]="color" [size]="size" width="20px" />
        <span>Products</span>
      </div>`,
  }),
};

export const BetweenContents: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:grid;gap:16px;max-width:320px">
        <span>Subtotal</span>
        <m-divider />
        <span>Total</span>
      </div>`,
  }),
};
