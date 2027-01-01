import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../button/button.component';
import { InputComponent } from '../input/input.component';
import type { PageChange } from '../paginator/paginator.component';
import { RatingStarsComponent } from '../rating-stars/rating-stars.component';
import { ToggleSwitchComponent } from '../toggleswitch/toggleswitch.component';
import {
  TableCellDirective,
  TableComponent,
  type TableColumn,
  TableExpandDirective,
  type TablePaginator,
} from './table.component';
import type { TableQuery } from './table-query';

// Small drawing standing for a product picture
const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path fill="${color}" d="M14 8l-9 5 3 7 4-2v14h16V18l4 2 3-7-9-5c-1 3-11 3-12 0z"/></svg>`,
  )}`;

const ORDERS = [
  {
    id: 'ORD-1042',
    image: picture('#10b981'),
    product: 'Vintage T-shirt',
    customer: { name: 'Amine B.' },
    status: 'pending',
    quantity: 2,
    total: 78,
    date: '2026-12-26T10:20:00Z',
    paid: false,
  },
  {
    id: 'ORD-1041',
    image: picture('#6366f1'),
    product: 'Hoodie',
    customer: { name: 'Sarra K.' },
    status: 'printing',
    quantity: 1,
    total: 89.5,
    date: '2026-12-24T16:05:00Z',
    paid: true,
  },
  {
    id: 'ORD-1040',
    image: picture('#f59e0b'),
    product: 'Tote bag',
    customer: { name: 'Youssef M.' },
    status: 'delivered',
    quantity: 12,
    total: 1290,
    date: '2026-12-19T08:45:00Z',
    paid: true,
  },
  {
    id: 'ORD-1039',
    image: picture('#ef4444'),
    product: 'Cap',
    customer: { name: 'Lina T.' },
    status: 'cancelled',
    quantity: 1,
    total: null,
    date: '2026-12-18T12:00:00Z',
    paid: false,
  },
];

const PRODUCT: TableColumn = { field: 'product', title: 'Product', icon: 'mi mi-bag-1' };
const CUSTOMER: TableColumn = { field: 'customer.name', title: 'Customer', icon: 'mi mi-user-1' };
const TOTAL: TableColumn = {
  field: 'total',
  title: 'Total',
  icon: 'mi mi-money-bag',
  type: 'currency',
  currency: 'TND',
};
const STATUS = {
  field: 'status',
  title: 'Status',
  icon: 'mi mi-info-circle',
  type: 'tag',
  tags: {
    pending: { label: 'Pending', variant: 'warning' },
    printing: { label: 'Printing', variant: 'info' },
    delivered: { label: 'Delivered', variant: 'success' },
    cancelled: { label: 'Cancelled', variant: 'danger' },
  },
} satisfies TableColumn;

// A component of the app, that the table doesn't know
@Component({
  selector: 'story-stock',
  template: `
    <span class="bar"><span [style.width.%]="percent()"></span></span>
    {{ value() }} / {{ max() }}
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      white-space: nowrap;
    }
    .bar {
      width: 80px;
      height: 6px;
      background: var(--m-surface-200);
    }
    .bar span {
      display: block;
      height: 100%;
      background: var(--m-primary-500);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class StockComponent {
  readonly value = input(0);
  readonly max = input(100);
  protected readonly percent = computed(() => Math.min(100, (this.value() / this.max()) * 100));
}

type TableArgs = {
  config: TableColumn[];
  data: unknown[];
  ariaLabel: string;
  rowKey: string;
  striped: boolean;
  loading: boolean;
  loadingRows: number | null;
  reorderableRows: boolean;
  reorderableColumns: boolean;
  resizableColumns: boolean;
  paginator: TablePaginator | boolean;
  rows: number;
  emptyTitle: string;
  emptyIcon: string;
  locale: string;
};

const WIDE: TableColumn[] = [
  { field: 'id', title: 'Order', icon: 'mi mi-cart-1' },
  PRODUCT,
  CUSTOMER,
  STATUS,
  { field: 'quantity', title: 'Quantity', type: 'number' },
  TOTAL,
  { field: 'date', title: 'Date', icon: 'mi mi-alarm', type: 'date' },
  { field: 'paid', title: 'Paid', type: 'boolean', align: 'center' },
];

const meta: Meta<TableArgs> = {
  title: 'Display/Table',
  component: TableComponent,
  decorators: [
    moduleMetadata({
      imports: [
        ButtonComponent,
        InputComponent,
        JsonPipe,
        TableComponent,
        TableCellDirective,
        TableExpandDirective,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Table described by its columns. Each entry of `config` gives a `field`, a `title`, an optional title `icon` and a `type`: `text` (default), `number`, `currency`, `date`, `boolean`, `image` or `tag`. For anything else, write the cell in a template and pass it with `[cells]="{ field: template }"`, or put `<ng-template mTableCell="field">` in the table.',
      },
    },
  },
  args: {
    config: [PRODUCT, CUSTOMER, STATUS, TOTAL],
    data: ORDERS,
    ariaLabel: 'Orders',
    rowKey: 'id',
    striped: false,
    loading: false,
    loadingRows: null,
    reorderableRows: false,
    reorderableColumns: false,
    resizableColumns: false,
    paginator: false,
    rows: 10,
    emptyTitle: 'common.noResults',
    emptyIcon: 'mi mi-search-1',
    locale: '',
  },
  render: (args) => ({
    props: args,
    template: `
      <m-table [config]="config" [data]="data" [ariaLabel]="ariaLabel" [rowKey]="rowKey" [striped]="striped"
        [loading]="loading" [loadingRows]="loadingRows" [paginator]="paginator" [rows]="rows"
        [reorderableRows]="reorderableRows" [reorderableColumns]="reorderableColumns" [resizableColumns]="resizableColumns"
        [emptyTitle]="emptyTitle" [emptyIcon]="emptyIcon" [locale]="locale" />`,
  }),
};
export default meta;
type Story = StoryObj<TableArgs>;

export const Playground: Story = {};

/** One column of each type. */
export const AllTypes: Story = {
  args: {
    config: [
      { field: 'image', title: 'Image', icon: 'mi mi-image-1', type: 'image', altField: 'product' },
      { field: 'product', title: 'Text', icon: 'mi mi-bag-1', type: 'text' },
      { ...STATUS, title: 'Tag' },
      { field: 'quantity', title: 'Number', icon: 'mi mi-cart-1', type: 'number' },
      { ...TOTAL, title: 'Amount' },
      { field: 'date', title: 'Date', icon: 'mi mi-alarm', type: 'date' },
      { field: 'paid', title: 'Boolean', icon: 'mi mi-tick-circle', type: 'boolean', align: 'center' },
    ],
  },
};

/** `loading`: the table keeps its columns and rows, with skeletons in the cells. */
export const Loading: Story = { args: { ...AllTypes.args, loading: true } };

/** Without data yet, `loadingRows` says how many rows to show. */
export const FirstLoading: Story = { args: { ...AllTypes.args, data: [], loading: true } };

const MANY_ORDERS = Array.from({ length: 42 }, (_, i) => ({
  ...ORDERS[i % ORDERS.length],
  id: `ORD-${1042 - i}`,
}));

/** `paginator`: `true`, or its options. `[(first)]` and `[(rows)]` hold the page. */
export const WithPagination: Story = {
  args: {
    config: [{ field: 'id', title: 'Order', icon: 'mi mi-cart-1' }, PRODUCT, CUSTOMER, STATUS, TOTAL],
    data: MANY_ORDERS,
    rows: 5,
    paginator: {
      rowsPerPageOptions: [5, 10, 20],
      showCurrentPageReport: true,
      currentPageReportTemplate: '{first} to {last} of {totalRecords}',
    },
  },
};

/** The server sends one page at a time: `totalRecords`, and `(pageChange)` to load the next one. */
export const ServerPagination: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const props = {
      config: WithPagination.args!.config,
      data: MANY_ORDERS.slice(0, 5),
      total: MANY_ORDERS.length,
      loading: signal(false),
      // Stands for a request to the server
      load({ first, rows }: PageChange) {
        props.loading.set(true);
        setTimeout(() => {
          props.data = MANY_ORDERS.slice(first, first + rows);
          props.loading.set(false);
        }, 800);
      },
    };
    return {
      props: { state: props },
      template: `
        <m-table [config]="state.config" [data]="state.data" [loading]="state.loading()" paginator [rows]="5"
          [totalRecords]="state.total" (pageChange)="state.load($event)" ariaLabel="Orders" />`,
    };
  },
};

const ORDER_COLUMNS: TableColumn[] = [
  { field: 'id', title: 'Order', icon: 'mi mi-cart-1' },
  PRODUCT,
  CUSTOMER,
  STATUS,
  TOTAL,
];

/**
 * `<ng-template mTableExpand let-row>` holds the details of a row, opened with the arrow.
 * `expandMode="single"` opens one row at a time.
 */
export const ExpandableRows: Story = {
  args: { config: ORDER_COLUMNS },
  render: (args) => ({
    props: { ...args, open: ['ORD-1041'] },
    template: `
      <m-table [config]="config" [data]="data" [(expanded)]="open" [ariaLabel]="ariaLabel" [striped]="striped"
        [locale]="locale">
        <ng-template mTableExpand let-row>
          <strong>{{ row.product }}</strong> x {{ row.quantity }}, for {{ row.customer.name }}
        </ng-template>
      </m-table>`,
  }),
};

/** `selectionMode="multiple"`: checkboxes, and `[(selection)]` holds the selected rows. */
export const MultipleSelection: Story = {
  args: { config: ORDER_COLUMNS },
  render: (args) => ({
    props: { ...args, selected: [ORDERS[1]] },
    template: `
      <m-table [config]="config" [data]="data" selectionMode="multiple" [(selection)]="selected"
        [ariaLabel]="ariaLabel" [striped]="striped" [loading]="loading" [locale]="locale" />
      <p style="margin-top:12px;font-size:14px">Selection: {{ selected.length }} row(s)</p>`,
  }),
};

/** `selectionMode="single"`: radios, for one row or none: another click on the selected one selects none. */
export const SingleSelection: Story = {
  args: { config: ORDER_COLUMNS },
  render: (args) => ({
    props: { ...args, selected: null },
    template: `
      <m-table [config]="config" [data]="data" selectionMode="single" [(selection)]="selected"
        [ariaLabel]="ariaLabel" [striped]="striped" [loading]="loading" [locale]="locale" />
      <p style="margin-top:12px;font-size:14px">Selection: {{ selected?.id ?? 'none' }}</p>`,
  }),
};

/** `clickable`: `(rowClick)` gives the row, e.g. to open its page. The buttons of a row still work. */
export const ClickableRows: Story = {
  args: {
    config: [...ORDER_COLUMNS, { field: 'actions', title: 'Actions', align: 'right' }],
  },
  render: (args) => ({
    props: { ...args, last: 'none' },
    template: `
      <m-table [config]="config" [data]="data" clickable (rowClick)="last = 'row ' + $event.row.id"
        [ariaLabel]="ariaLabel" [striped]="striped" [loading]="loading" [locale]="locale">
        <ng-template mTableCell="actions" let-row="row">
          <m-button severity="danger" variant="text" size="xs" iconOnly icon="mi mi-trash-1"
            [ariaLabel]="'Delete ' + row.id" (click)="last = 'button ' + row.id" />
        </ng-template>
      </m-table>
      <p style="margin-top:12px;font-size:14px">Last click: {{ last }}</p>`,
  }),
};

/**
 * `reorderableRows`: a handle to drag the rows, or to move them with the up and down arrows.
 * `(rowReorder)` gives `dragIndex`, `dropIndex` and the `data` in the new order.
 */
export const ReorderableRows: Story = {
  args: { config: ORDER_COLUMNS, reorderableRows: true },
  render: (args) => ({
    props: { ...args, lastMove: 'none' },
    template: `
      <m-table [config]="config" [data]="data" [reorderableRows]="reorderableRows"
        [reorderableColumns]="reorderableColumns" [paginator]="paginator" [rows]="rows"
        (rowReorder)="lastMove = $event.data[$event.dropIndex].id + ', from ' + ($event.dragIndex + 1) + ' to ' + ($event.dropIndex + 1)"
        [ariaLabel]="ariaLabel" [striped]="striped" [loading]="loading" [locale]="locale" />
      <p style="margin-top:12px;font-size:14px">Last move: {{ lastMove }}</p>`,
  }),
};

/**
 * `reorderableColumns`: the columns move by their header, or with Ctrl and the left and right
 * arrows. `(columnReorder)` gives the `columns` in the new order. The frozen ones stay in place.
 */
export const ReorderableColumns: Story = {
  args: { config: ORDER_COLUMNS, reorderableColumns: true },
  render: (args) => ({
    props: {
      ...args,
      lastMove: 'none',
      titles: (columns: TableColumn[]) => columns.map((column) => column.title).join(', '),
    },
    template: `
      <m-table [config]="config" [data]="data" [reorderableRows]="reorderableRows"
        [reorderableColumns]="reorderableColumns" (columnReorder)="lastMove = titles($event.columns)"
        [ariaLabel]="ariaLabel" [striped]="striped" [loading]="loading" [locale]="locale" />
      <p style="margin-top:12px;font-size:14px">New order: {{ lastMove }}</p>`,
  }),
};

/**
 * `resizableColumns`: drag the edge of a header, or use the left and right arrows on it. A double
 * click fits the content. `(columnResize)` gives the `field`, its `width` and the `columns` with
 * their widths: keep them, and give them back as `config` to show the same table next time.
 */
export const ResizableColumns: Story = {
  args: { config: ORDER_COLUMNS, resizableColumns: true },
  render: (args) => ({
    props: { ...args, last: 'none' },
    template: `
      <m-table [config]="config" [data]="data" [resizableColumns]="resizableColumns"
        [reorderableRows]="reorderableRows" [reorderableColumns]="reorderableColumns"
        (columnResize)="last = $event.field + ', ' + $event.width + ' px'"
        [ariaLabel]="ariaLabel" [striped]="striped" [loading]="loading" [locale]="locale" />
      <p style="margin-top:12px;font-size:14px">Last width: {{ last }}</p>`,
  }),
};

/** A column drawn by the parent, here the actions. */
export const CustomCell: Story = {
  args: {
    config: [PRODUCT, STATUS, TOTAL, { field: 'actions', title: 'Actions', align: 'right' }],
  },
  render: (args) => ({
    props: args,
    template: `
      <m-table [config]="config" [data]="data" [ariaLabel]="ariaLabel" [locale]="locale">
        <ng-template mTableCell="actions" let-row="row">
          <m-button severity="secondary" variant="text" size="xs" iconOnly icon="mi mi-edit-1" [ariaLabel]="'Edit ' + row.id" />
          <m-button severity="danger" variant="text" size="xs" iconOnly icon="mi mi-trash-1" [ariaLabel]="'Delete ' + row.id" />
        </ng-template>
      </m-table>`,
  }),
};

/**
 * Any component in a column, even one of your app: write it in a template, and pass the template
 * to `[cells]` with the field of the column. `let-value` is the value of the cell.
 */
export const CustomComponents: Story = {
  decorators: [
    moduleMetadata({ imports: [StockComponent, RatingStarsComponent, ToggleSwitchComponent] }),
  ],
  args: {
    config: [
      PRODUCT,
      { field: 'quantity', title: 'Stock' },
      { field: 'rating', title: 'Rating' },
      { field: 'paid', title: 'Paid' },
      { field: 'actions', title: 'Actions', align: 'right' },
    ],
  },
  render: (args) => ({
    props: { ...args, last: signal('—') },
    template: `
      <m-table [config]="config" [data]="data" [ariaLabel]="ariaLabel" [locale]="locale" [loading]="loading"
        [cells]="{ quantity: stock, rating: rating, paid: paid, actions: actions }" />

      <ng-template #stock let-value>
        <story-stock [value]="value" [max]="12" />
      </ng-template>
      <ng-template #rating let-row="row">
        <m-rating-stars [value]="row.paid ? 5 : 3" />
      </ng-template>
      <ng-template #paid let-value let-row="row">
        <m-toggleswitch [checked]="value" [ariaLabel]="'Paid: ' + row.id"
          (checkedChange)="last.set(row.id + ($event ? ' paid' : ' not paid'))" />
      </ng-template>
      <ng-template #actions let-row="row">
        <m-button severity="secondary" size="xs" (click)="last.set(row.id + ' opened')">{{ row.status === 'delivered' ? 'Invoice' : 'Track' }}</m-button>
      </ng-template>

      <p style="margin-top:12px">Last action: {{ last() }}</p>`,
  }),
};

/** Follows the screen: full width when there is room, scrolls sideways by itself when there isn't. */
export const Responsive: Story = {
  args: { config: WIDE },
};

/** The same table on a phone screen. */
export const ResponsiveMobile: Story = {
  args: Responsive.args,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

/** `frozen: true` on a column: it stays on the left while the others scroll. */
export const FrozenColumn: Story = {
  args: { config: WIDE.map((c) => (c.field === 'id' ? { ...c, frozen: true } : c)) },
  globals: { viewport: { value: 'mobile2', isRotated: false } },
};

/** Several frozen columns line up next to each other. */
export const SeveralFrozenColumns: Story = {
  args: {
    config: WIDE.map((c) => (['id', 'product'].includes(c.field) ? { ...c, frozen: true } : c)),
    striped: true,
  },
  globals: { viewport: { value: 'mobile2', isRotated: false } },
};

/** `frozen: 'right'` keeps the actions at hand. */
export const FrozenActions: Story = {
  args: {
    config: [...WIDE, { field: 'actions', title: 'Actions', align: 'right', frozen: 'right' }],
  },
  render: CustomCell.render,
  globals: { viewport: { value: 'mobile2', isRotated: false } },
};

export const Striped: Story = { args: { striped: true } };

export const Empty: Story = {
  args: { data: [], emptyTitle: 'No orders', emptyIcon: 'mi mi-bag-1' },
};

const SORTABLE: TableColumn[] = WIDE.map((column) => ({
  ...column,
  sortable: true,
  filterable: true,
}));

/**
 * `sortable` on a column: a click on its title sorts it up, then down, then no more. With Shift,
 * several columns are sorted one inside the other. `[(sort)]` holds the order.
 */
export const Sorting: Story = {
  args: { config: ORDER_COLUMNS.map((column) => ({ ...column, sortable: true })), data: MANY_ORDERS },
  render: (args) => ({
    props: { ...args, sort: [{ field: 'total', direction: 'desc' }] },
    template: `
      <m-table [config]="config" [data]="data" [(sort)]="sort" paginator [rows]="5"
        [reorderableColumns]="reorderableColumns" [resizableColumns]="resizableColumns"
        [ariaLabel]="ariaLabel" [striped]="striped" [loading]="loading" [locale]="locale" />
      <p style="margin-top:12px;font-size:14px">Sort: {{ sort | json }}</p>`,
  }),
};

/**
 * `filterable` on a column: a button in its header, with the fields of its type. `[(filters)]` holds
 * the values, and `search` looks in all the columns.
 */
export const Filtering: Story = {
  args: { config: SORTABLE, data: MANY_ORDERS },
  render: (args) => ({
    props: { ...args, search: signal(''), filters: {} },
    template: `
      <m-input icon="mi mi-search-1" placeholder="Search..." ariaLabel="Search"
        [value]="search()" (valueChange)="search.set($event)" style="margin-bottom:12px" />
      <m-table [config]="config" [data]="data" [(filters)]="filters" [search]="search()" paginator [rows]="5"
        selectionMode="multiple" [ariaLabel]="ariaLabel" [striped]="striped" [loading]="loading" [locale]="locale" />
      <p style="margin-top:12px;font-size:14px">Filters: {{ filters | json }}</p>`,
  }),
};

/** With `totalRecords`, the server does the work: `(query)` gives the page, the sort and the filters. */
export const ServerSortAndFilters: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const asked = signal('');
    return {
      props: {
        state: {
          config: SORTABLE,
          data: MANY_ORDERS.slice(0, 5),
          total: MANY_ORDERS.length,
          asked,
          load: (query: TableQuery) => asked.set(JSON.stringify(query)),
        },
      },
      template: `
        <m-table [config]="state.config" [data]="state.data" paginator [rows]="5" [totalRecords]="state.total"
          (query)="state.load($event)" ariaLabel="Orders" />
        <p style="margin-top:12px;font-size:14px">Request: {{ state.asked() }}</p>`,
    };
  },
};

/** `scrollHeight`: the rows scroll under the header. */
export const ScrollHeight: Story = {
  args: { config: ORDER_COLUMNS, data: MANY_ORDERS },
  render: (args) => ({
    props: args,
    template: `
      <m-table [config]="config" [data]="data" scrollHeight="300px" [reorderableRows]="reorderableRows"
        [ariaLabel]="ariaLabel" [striped]="striped" [loading]="loading" [locale]="locale" />`,
  }),
};

/** `virtualScroll`: only the visible rows are in the page, here out of 50 000. */
export const VirtualScroll: Story = {
  args: { config: SORTABLE.map((c) => (c.field === 'id' ? { ...c, frozen: true } : c)) },
  render: (args) => ({
    props: {
      ...args,
      data: Array.from({ length: 50_000 }, (_, i) => ({
        ...ORDERS[i % ORDERS.length],
        id: `ORD-${i + 1}`,
        quantity: (i * 7919) % 1000,
      })),
    },
    template: `
      <m-table [config]="config" [data]="data" virtualScroll scrollHeight="400px" selectionMode="multiple"
        [resizableColumns]="resizableColumns" [ariaLabel]="ariaLabel" [striped]="striped"
        [loading]="loading" [locale]="locale" />`,
  }),
};

/** `groupBy` puts the rows together, `total` in a column adds them up, and `groupTotals` does it for each group. */
export const GroupsAndTotals: Story = {
  args: {
    config: SORTABLE.map((c) => (c.field === 'total' ? { ...c, total: 'sum' } : c)),
    data: MANY_ORDERS.slice(0, 12),
  },
  render: (args) => ({
    props: args,
    template: `
      <m-table [config]="config" [data]="data" groupBy="status" groupTotals [ariaLabel]="ariaLabel"
        [striped]="striped" [loading]="loading" [locale]="locale" />`,
  }),
};

/** `exportCsv()` and `exportExcel()` download the rows found, in their order, with the columns shown. */
export const Export: Story = {
  args: { config: SORTABLE, data: MANY_ORDERS },
  render: (args) => ({
    props: args,
    template: `
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <m-button size="sm" severity="secondary" variant="outlined" icon="mi mi-download-1" (click)="table.exportExcel({ filename: 'orders' })">Excel</m-button>
        <m-button size="sm" severity="secondary" variant="outlined" icon="mi mi-download-1" (click)="table.exportCsv({ filename: 'orders' })">CSV</m-button>
      </div>
      <m-table #table [config]="config" [data]="data" paginator [rows]="5" [ariaLabel]="ariaLabel" [locale]="locale" />`,
  }),
};

/** `columnChooser` picks the columns. With `stateKey`, the sort, the filters and the columns are still there after a reload. */
export const ColumnsAndSavedState: Story = {
  args: { config: SORTABLE, data: MANY_ORDERS },
  render: (args) => ({
    props: args,
    template: `
      <m-button size="sm" severity="secondary" variant="text" (click)="table.resetState()" style="margin-bottom:12px">Reset</m-button>
      <m-table #table [config]="config" [data]="data" paginator [rows]="5" columnChooser stateKey="story-orders"
        reorderableColumns resizableColumns [ariaLabel]="ariaLabel" [locale]="locale" />`,
  }),
};
