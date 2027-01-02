import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { SpeedDialComponent, type SpeedDialDirection, type SpeedDialItem } from './speed-dial.component';

const ITEMS: SpeedDialItem[] = [
  { label: 'New order', icon: 'mi mi-cart-1' },
  { label: 'New customer', icon: 'mi mi-user-1' },
  { label: 'Share', icon: 'mi mi-share-1' },
];

type SpeedDialArgs = {
  direction: SpeedDialDirection;
  open: boolean;
  showLabels: boolean;
  disabled: boolean;
};

const meta: Meta<SpeedDialArgs> = {
  title: 'Actions/SpeedDial',
  component: SpeedDialComponent,
  decorators: [moduleMetadata({ imports: [SpeedDialComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Round button that opens a few actions. It stays where it is put: `position: fixed` on `m-speed-dial` makes it float over the page. Keyboard: Enter opens, the arrows move, Escape closes.',
      },
    },
  },
  argTypes: { direction: { control: 'inline-radio', options: ['up', 'down', 'left', 'right'] } },
  args: { direction: 'up', open: false, showLabels: true, disabled: false },
  render: (args) => ({
    props: { ...args, items: ITEMS },
    template: `
      <div style="display:grid;place-items:center;height:440px">
        <m-speed-dial [items]="items" [direction]="direction" [showLabels]="showLabels" [disabled]="disabled"
          [(open)]="open" />
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<SpeedDialArgs>;

export const Playground: Story = {};
export const Open: Story = { args: { open: true } };
/** On a row, a label shows over the action under the pointer or focused. */
export const ToTheRight: Story = { args: { direction: 'right', open: true } };
