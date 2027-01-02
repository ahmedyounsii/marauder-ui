import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LineChartComponent, type LineChartConfig } from './line-chart.component';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const VISITS: LineChartConfig = {
  title: 'Visits by month',
  labels: MONTHS,
  series: [
    {
      name: 'Mobile',
      data: [8200, 9100, 10400, 9800, 12100, 13900, 15200, 14800, 16100, 17900, 19200, 21400],
    },
    {
      name: 'Desktop',
      data: [11200, 10900, 11800, 11100, 10700, 10200, 9100, 8800, 10900, 11600, 12100, 11700],
    },
  ],
};

const meta: Meta<LineChartComponent> = {
  title: 'Charts/LineChart',
  component: LineChartComponent,
  decorators: [moduleMetadata({ imports: [LineChartComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'How values change over time. Everything is in `[config]`. Drawn in SVG, without another library. The values of every line show when the pointer is over the chart, or with the arrows of the keyboard.',
      },
    },
  },
  args: { config: VISITS },
  render: (args) => ({ props: args, template: `<m-line-chart [config]="config" />` }),
};
export default meta;
type Story = StoryObj<LineChartComponent>;

export const Playground: Story = {};

export const SmoothArea: Story = { args: { config: { ...VISITS, smooth: true, area: true } } };

export const Points: Story = { args: { config: { ...VISITS, points: true } } };

/** A `null` value cuts the line. */
export const MissingValues: Story = {
  args: {
    config: {
      title: 'Temperature',
      labels: MONTHS,
      series: [{ name: 'Temperature', data: [-4, -2, 5, 11, null, null, 24, 23, null, 12, 4, -1] }],
      format: (value) => `${value} °C`,
    },
  },
};

/** `min` lets the axis start higher than 0, to see small changes. */
export const StartOfTheAxis: Story = {
  args: {
    config: {
      title: 'Availability',
      labels: MONTHS,
      series: [
        {
          name: 'Availability',
          data: [
            0.991, 0.994, 0.989, 0.995, 0.997, 0.996, 0.992, 0.998, 0.999, 0.997, 0.998, 0.999,
          ],
        },
      ],
      min: 0.98,
      max: 1,
      format: { style: 'percent', maximumFractionDigits: 1 },
    },
  },
};

export const ManyValues: Story = {
  args: {
    config: {
      title: 'Price over a year',
      labels: Array.from({ length: 365 }, (_, day) => `Day ${day + 1}`),
      series: [
        {
          name: 'Price',
          data: Array.from({ length: 365 }, (_, day) =>
            Math.round(100 + day / 6 + 18 * Math.sin(day / 20) + 6 * Math.sin(day / 3)),
          ),
        },
      ],
      area: true,
    },
  },
};
