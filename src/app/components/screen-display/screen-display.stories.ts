import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { CardComponent } from '../card/card.component';
import { BarChartComponent, type BarChartConfig } from '../chart/bar-chart.component';
import { LineChartComponent, type LineChartConfig } from '../chart/line-chart.component';
import { PieChartComponent, type PieChartConfig } from '../chart/pie-chart.component';
import { TableComponent, type TableColumn } from '../table/table.component';
import { ScreenDisplayRowComponent } from './screen-display-row.component';
import { ScreenDisplayWidgetComponent } from './screen-display-widget.component';
import { ScreenDisplayComponent } from './screen-display.component';
import type { ScreenDisplayLayout } from './screen-layouts';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const SALES: BarChartConfig = {
  title: 'Sales by month',
  labels: MONTHS,
  series: [
    { name: 'Shop', data: [1200, 1900, 1500, 2200, 1800, 2600] },
    { name: 'Website', data: [800, 1400, 2100, 1900, 2400, 3100] },
  ],
  height: 220,
};
const VISITS: LineChartConfig = {
  title: 'Visits',
  labels: MONTHS,
  series: [{ name: 'Visits', data: [320, 410, 380, 560, 610, 720] }],
  height: 220,
  smooth: true,
  area: true,
};
const ORDERS: PieChartConfig = {
  title: 'Orders',
  data: [
    { label: 'Delivered', value: 62 },
    { label: 'On the way', value: 25 },
    { label: 'Returned', value: 13 },
  ],
  height: 200,
  donut: true,
  showTotal: true,
};
const COLUMNS: TableColumn[] = [
  { field: 'id', title: 'Order' },
  { field: 'customer', title: 'Customer' },
  { field: 'city', title: 'City' },
  { field: 'total', title: 'Total', type: 'currency', currency: 'EUR' },
];
const ROWS = [
  { id: 'A-1042', customer: 'Asiya Javayant', city: 'Tunis', total: 128.5 },
  { id: 'A-1043', customer: 'Elwin Sharvill', city: 'Paris', total: 64 },
  { id: 'A-1044', customer: 'Onyama Limba', city: 'Lyon', total: 212.9 },
  { id: 'A-1045', customer: 'Anna Fali', city: 'Sfax', total: 39.9 },
];

type ScreenDisplayArgs = {
  layout: ScreenDisplayLayout;
  editable: boolean;
  layoutChange: unknown;
};

const widgets = (breakpoints = '') => `
  <m-screen-display-row key="charts"${breakpoints}>
    <m-screen-display-widget key="sales" label="Sales" cols="col-4 col-md-6 col-sm-12">
      <m-card><m-bar-chart [config]="sales" /></m-card>
    </m-screen-display-widget>
    <m-screen-display-widget key="visits" label="Visits" cols="col-4 col-md-6 col-sm-12">
      <m-card><m-line-chart [config]="visits" /></m-card>
    </m-screen-display-widget>
    <m-screen-display-widget key="orders" label="Orders" cols="col-4 col-md-12 col-sm-12">
      <m-card><m-pie-chart [config]="orders" /></m-card>
    </m-screen-display-widget>
  </m-screen-display-row>
  <m-screen-display-row key="bottom">
    <m-screen-display-widget key="table" label="Last orders" cols="col-12">
      <m-table [config]="orderColumns" [data]="lastOrders" />
    </m-screen-display-widget>
  </m-screen-display-row>`;

const display = (args: ScreenDisplayArgs, rows: string) => ({
  props: {
    ...args,
    sales: SALES,
    visits: VISITS,
    orders: ORDERS,
    orderColumns: COLUMNS,
    lastOrders: ROWS,
  },
  template: `<m-screen-display [layout]="layout" [editable]="editable" (layoutChange)="layout = $event; layoutChange($event)">
  <strong displayHeader>Dashboard</strong>${rows}
</m-screen-display>`,
});

const meta: Meta<ScreenDisplayArgs> = {
  title: 'Display/ScreenDisplay',
  component: ScreenDisplayComponent,
  decorators: [
    moduleMetadata({
      imports: [
        ScreenDisplayComponent,
        ScreenDisplayRowComponent,
        ScreenDisplayWidgetComponent,
        CardComponent,
        BarChartComponent,
        LineChartComponent,
        PieChartComponent,
        TableComponent,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Widgets in rows of 12 columns. "Modify" opens a dialog with a small copy of each widget: drag it to another place, to another row, or between two rows for a new one, and drag its edge to change its columns. Nothing changes on the page before "Save".',
      },
    },
  },
  args: { layout: [], editable: true, layoutChange: fn() },
  render: (args) => display(args, widgets()),
};
export default meta;
type Story = StoryObj<ScreenDisplayArgs>;

/** Three charts, then a table. */
export const Playground: Story = {};

/** `[(layout)]` is what the user saved: keep it, and give it back the next time. */
export const SavedLayout: Story = {
  args: {
    layout: [
      {
        key: 'bottom',
        widgets: [
          { key: 'table', cols: 'col-8 col-md-12 col-sm-12' },
          { key: 'orders', cols: 'col-4 col-md-12 col-sm-12' },
        ],
      },
      {
        key: 'charts',
        widgets: [
          { key: 'visits', cols: 'col-6 col-md-6 col-sm-12' },
          { key: 'sales', cols: 'col-6 col-md-6 col-sm-12' },
        ],
      },
    ],
  },
};

/**
 * `[breakpoints]` of a row: here the charts take their medium columns under 1400px, and the small
 * ones under 800px. The other row keeps the default ones, 992px and 640px.
 */
export const Breakpoints: Story = {
  render: (args) => display(args, widgets(' [breakpoints]="{ md: 1000, sm: 800 }"')),
};

/** `[editable]="false"`: without the button. */
export const NotEditable: Story = { args: { editable: false } };
