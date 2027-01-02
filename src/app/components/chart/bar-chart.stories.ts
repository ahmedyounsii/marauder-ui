import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { BarChartComponent, type BarChartConfig } from './bar-chart.component';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const SALES: BarChartConfig = {
  title: 'Sales by month',
  labels: MONTHS,
  series: [
    { name: 'Shop', data: [1200, 1900, 1500, 2200, 1800, 2600] },
    { name: 'Website', data: [800, 1400, 2100, 1900, 2400, 3100] },
    { name: 'Marketplace', data: [400, 600, 500, 900, 1100, 1000] },
  ],
  format: { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 },
};

const meta: Meta<BarChartComponent> = {
  title: 'Charts/BarChart',
  component: BarChartComponent,
  decorators: [moduleMetadata({ imports: [BarChartComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Compares amounts, in groups or stacked. Everything is in `[config]`. Drawn in SVG, without another library. The values show when the pointer is over a group, or with the arrows of the keyboard.',
      },
    },
  },
  args: { config: SALES },
  render: (args) => ({ props: args, template: `<m-bar-chart [config]="config" />` }),
};
export default meta;
type Story = StoryObj<BarChartComponent>;

export const Playground: Story = {};

export const Stacked: Story = { args: { config: { ...SALES, stacked: true } } };

/** `showValues` writes the values where they fit. */
export const OneSeries: Story = {
  args: {
    config: {
      title: 'Orders by month',
      labels: MONTHS,
      series: [{ name: 'Orders', data: [42, 58, 51, 74, 69, 88] }],
      showValues: true,
    },
  },
};

/** For long labels. */
export const Horizontal: Story = {
  args: {
    config: {
      title: 'Best products',
      labels: ['Vintage T-shirt', 'Organic cotton hoodie', 'Tote bag', 'Embroidered cap', 'Mug'],
      series: [{ name: 'Sold', data: [12840, 9320, 7150, 4480, 2210] }],
      horizontal: true,
      showValues: true,
      height: 240,
    },
  },
};

export const NegativeValues: Story = {
  args: {
    config: {
      title: 'Profit by month',
      labels: MONTHS,
      series: [{ name: 'Profit', data: [320, -140, 210, -60, 430, 510] }],
      format: { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 },
      showValues: true,
    },
  },
};

/** `radius` rounds the end of the bars, in px. They stay straight where they start. */
export const Radius: Story = { args: { config: { ...SALES, radius: 6 } } };

/** Stacked, only the end of the whole bar is round. */
export const RadiusOfAStack: Story = { args: { config: { ...SALES, stacked: true, radius: 6 } } };

/** `color` of a series, and `--m-chart-bar-radius` for the end of the bars. */
export const Colors: Story = {
  render: () => ({
    props: {
      config: {
        title: 'Visitors',
        labels: MONTHS,
        series: [
          { name: 'New', data: [30, 45, 38, 60, 52, 70], color: 'var(--m-primary-500)' },
          { name: 'Known', data: [20, 25, 31, 28, 40, 44], color: 'var(--m-surface-400)' },
        ],
      } satisfies BarChartConfig,
    },
    template: `<m-bar-chart [config]="config" style="--m-chart-bar-radius: 4px" />`,
  }),
};

/** `table` shows the values under the chart. Without it, only screen readers have them. */
export const WithTable: Story = { args: { config: { ...SALES, table: true } } };

export const Empty: Story = {
  args: { config: { title: 'Sales by month', labels: [], series: [], height: 160 } },
};
