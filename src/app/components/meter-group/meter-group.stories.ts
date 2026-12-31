import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import {
  MeterGroupComponent,
  type MeterGroupItem,
  type MeterGroupSize,
} from './meter-group.component';

const DISK: MeterGroupItem[] = [
  { label: 'Apps', value: 14 },
  { label: 'Messages', value: 12 },
  { label: 'Media', value: 8 },
  { label: 'System', value: 12 },
  { label: 'Documents', value: 6 },
  { label: 'Cache', value: 11 },
  { label: 'Other', value: 9 },
];

type MeterGroupArgs = {
  items: MeterGroupItem[];
  max: number;
  label: string;
  showLabel: boolean;
  showLegend: boolean;
  size: MeterGroupSize;
};

const meta: Meta<MeterGroupArgs> = {
  title: 'Display/MeterGroup',
  component: MeterGroupComponent,
  decorators: [moduleMetadata({ imports: [MeterGroupComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Parts of a whole on a single bar, e.g. what fills a disk. Each item takes its share of `max` (100 by default) and the rest stays empty. `label` names the group for screen readers.',
      },
    },
  },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
  args: {
    items: DISK,
    max: 100,
    label: 'Disk usage',
    showLabel: true,
    showLegend: true,
    size: 'md',
  },
  render: (args) => ({
    props: args,
    template: `
      <m-meter-group style="max-width:450px" [items]="items" [max]="max" [label]="label" [showLabel]="showLabel"
        [showLegend]="showLegend" [size]="size" />`,
  }),
};
export default meta;
type Story = StoryObj<MeterGroupArgs>;

export const Playground: Story = {};

/** `max` is the value of the full bar, here 256 GB. The legend shows percents of it. */
export const Max: Story = {
  args: {
    max: 256,
    label: 'Storage (256 GB)',
    items: [
      { label: 'Photos', value: 96 },
      { label: 'Videos', value: 64 },
      { label: 'Music', value: 16 },
    ],
  },
};

/** `color` takes any CSS color; the `--m-*` ones follow the dark mode. */
export const Colors: Story = {
  args: {
    label: 'Orders',
    items: [
      { label: 'Delivered', value: 60, color: 'var(--m-green-500)' },
      { label: 'Pending', value: 25, color: 'var(--m-amber-500)' },
      { label: 'Cancelled', value: 15, color: 'var(--m-red-500)' },
    ],
  },
};

/** `icon` replaces the dot of the item in the legend, in the same color. */
export const Icons: Story = {
  args: {
    items: [
      { label: 'Apps', value: 14, icon: 'mi mi-apps-grid-1' },
      { label: 'Messages', value: 12, icon: 'mi mi-chat-1' },
      { label: 'Photos', value: 8, icon: 'mi mi-image-1' },
      { label: 'Music', value: 12, icon: 'mi mi-music-note-1' },
      { label: 'Documents', value: 6, icon: 'mi mi-file-1' },
    ],
  },
};

/** Without the legend, screen readers still read the items. */
export const Bare: Story = { args: { showLabel: false, showLegend: false } };

export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { items: DISK, sizes: ['sm', 'md', 'lg'] },
    template: `
      <div style="display:flex;flex-direction:column;gap:24px;max-width:450px">
        @for (size of sizes; track size) {
          <m-meter-group [items]="items" [size]="size" [label]="'Disk usage, ' + size" showLabel />
        }
      </div>`,
  }),
};

/** `--m-meter-group-radius` and `--m-meter-group-height`. */
export const Rounded: Story = {
  args: { showLabel: false },
  render: (args) => ({
    props: args,
    template: `
      <m-meter-group [items]="items" [label]="label"
        style="max-width:450px; --m-meter-group-radius: 999px; --m-meter-group-height: 10px" />`,
  }),
};
