import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { PieChartComponent, type PieChartConfig } from './pie-chart.component';

const ORDERS: PieChartConfig = {
  title: 'Orders by status',
  data: [
    { label: 'Delivered', value: 620 },
    { label: 'On the way', value: 250 },
    { label: 'Preparing', value: 180 },
    { label: 'Returned', value: 70 },
  ],
};

const meta: Meta<PieChartComponent> = {
  title: 'Charts/PieChart',
  component: PieChartComponent,
  decorators: [moduleMetadata({ imports: [PieChartComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Parts of a whole. Everything is in `[config]`. Drawn in SVG, without another library. Each slice shows its value when the pointer is over it, or with the arrows of the keyboard. With more than six slices or so, a bar chart is easier to read.',
      },
    },
  },
  args: { config: ORDERS },
  render: (args) => ({ props: args, template: `<m-pie-chart [config]="config" />` }),
};
export default meta;
type Story = StoryObj<PieChartComponent>;

export const Playground: Story = {};

export const Donut: Story = { args: { config: { ...ORDERS, donut: true, showTotal: true } } };

/** `radius` rounds the corners of the slices, in px. */
export const Radius: Story = {
  args: { config: { ...ORDERS, donut: true, showTotal: true, radius: 8 } },
};

/** A disc keeps the point of its slices in the middle. */
export const RadiusOfADisc: Story = { args: { config: { ...ORDERS, radius: 8 } } };

export const Colors: Story = {
  args: {
    config: {
      title: 'Payments',
      data: [
        { label: 'Paid', value: 8400, color: 'var(--m-green-500)' },
        { label: 'Pending', value: 2100, color: 'var(--m-amber-500)' },
        { label: 'Refused', value: 600, color: 'var(--m-red-500)' },
      ],
      format: { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 },
      donut: true,
      showTotal: true,
    },
  },
};

/** `table` shows the values under the chart. Without it, only screen readers have them. */
export const WithTable: Story = { args: { config: { ...ORDERS, table: true } } };

export const Empty: Story = {
  args: { config: { title: 'Orders by status', data: [], emptyText: 'No order yet' } },
};
