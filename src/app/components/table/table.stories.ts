import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { TableCellDirective, TableComponent, type TableColumn } from './table.component';

// Small drawing standing for a product picture
const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path fill="${color}" d="M14 8l-9 5 3 7 4-2v14h16V18l4 2 3-7-9-5c-1 3-11 3-12 0z"/></svg>`,
  )}`;

const ORDERS = [
  {
    id: 'CMD-1042',
    image: picture('#10b981'),
    product: 'T-shirt vintage',
    customer: { name: 'Amine B.' },
    status: 'pending',
    labels: ['new', 'gift'],
    quantity: 2,
    total: 78,
    date: '2026-12-26T10:20:00Z',
    paid: false,
  },
  {
    id: 'CMD-1041',
    image: picture('#6366f1'),
    product: 'Sweat à capuche',
    customer: { name: 'Sarra K.' },
    status: 'printing',
    labels: ['gift'],
    quantity: 1,
    total: 89.5,
    date: '2026-12-24T16:05:00Z',
    paid: true,
  },
  {
    id: 'CMD-1040',
    image: picture('#f59e0b'),
    product: 'Tote bag',
    customer: { name: 'Youssef M.' },
    status: 'delivered',
    labels: [],
    quantity: 12,
    total: 1290,
    date: '2026-12-19T08:45:00Z',
    paid: true,
  },
  {
    id: 'CMD-1039',
    image: picture('#ef4444'),
    product: 'Casquette',
    customer: { name: 'Lina T.' },
    status: 'cancelled',
    labels: ['new'],
    quantity: 1,
    total: null,
    date: '2026-12-18T12:00:00Z',
    paid: false,
  },
];

const PRODUCT: TableColumn = { field: 'product', title: 'Produit', icon: 'mi mi-bag-1' };
const CUSTOMER: TableColumn = { field: 'customer.name', title: 'Client', icon: 'mi mi-user-1' };
const TOTAL: TableColumn = {
  field: 'total',
  title: 'Total',
  icon: 'mi mi-money-bag',
  type: 'currency',
  currency: 'TND',
};
const STATUS = {
  field: 'status',
  title: 'Statut',
  icon: 'mi mi-info-circle',
  type: 'tag',
  tags: {
    pending: { label: 'En attente', variant: 'warning' },
    printing: { label: 'Impression', variant: 'info' },
    delivered: { label: 'Livrée', variant: 'success' },
    cancelled: { label: 'Annulée', variant: 'danger' },
  },
} satisfies TableColumn;

type TableArgs = {
  config: TableColumn[];
  data: unknown[];
  ariaLabel: string;
  rowKey: string;
  striped: boolean;
  emptyTitle: string;
  emptyIcon: string;
  locale: string;
};

const WIDE: TableColumn[] = [
  { field: 'id', title: 'Commande', icon: 'mi mi-cart-1' },
  PRODUCT,
  CUSTOMER,
  STATUS,
  { field: 'quantity', title: 'Quantité', type: 'number' },
  TOTAL,
  { field: 'date', title: 'Date', icon: 'mi mi-alarm', type: 'date' },
  { field: 'paid', title: 'Payée', type: 'boolean', align: 'center' },
];

const meta: Meta<TableArgs> = {
  title: 'Display/Table',
  component: TableComponent,
  decorators: [moduleMetadata({ imports: [TableComponent, TableCellDirective] })],
  parameters: {
    docs: {
      description: {
        component:
          'Table described by its columns. Each entry of `config` gives a `field`, a `title`, an optional title `icon` and a `type`: `text` (default), `number`, `currency`, `date`, `boolean`, `image` or `tag`. For anything else, add `<ng-template mTableCell="field">`.',
      },
    },
  },
  args: {
    config: [PRODUCT, CUSTOMER, STATUS, TOTAL],
    data: ORDERS,
    ariaLabel: 'Commandes',
    rowKey: 'id',
    striped: false,
    emptyTitle: 'common.noResults',
    emptyIcon: 'mi mi-search-1',
    locale: 'fr-TN',
  },
  render: (args) => ({
    props: args,
    template: `
      <m-table [config]="config" [data]="data" [ariaLabel]="ariaLabel" [rowKey]="rowKey" [striped]="striped"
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
      { field: 'product', title: 'Texte', icon: 'mi mi-bag-1', type: 'text' },
      { ...STATUS, title: 'Tag' },
      { field: 'quantity', title: 'Nombre', icon: 'mi mi-cart-1', type: 'number' },
      { ...TOTAL, title: 'Montant' },
      { field: 'date', title: 'Date', icon: 'mi mi-alarm', type: 'date' },
      { field: 'paid', title: 'Booléen', icon: 'mi mi-tick-circle', type: 'boolean', align: 'center' },
    ],
  },
};

/** `display: 'dot'` on a tag column. */
export const DotTags: Story = {
  args: { config: [PRODUCT, CUSTOMER, { ...STATUS, display: 'dot' as const }, TOTAL] },
};

/** An array gives several tags. A value missing from `tags` is shown as is, in neutral. */
export const SeveralTags: Story = {
  args: {
    config: [
      PRODUCT,
      {
        field: 'labels',
        title: 'Étiquettes',
        icon: 'mi mi-star',
        type: 'tag',
        tags: { new: { label: 'Nouveau', variant: 'primary', icon: 'mi mi-flash' } },
      },
    ],
  },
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
          <button type="button" class="m-btn m-btn-secondary m-btn-text m-btn-icon-xs" [attr.aria-label]="'Modifier ' + row.id">
            <i class="mi mi-edit-1" aria-hidden="true"></i>
          </button>
          <button type="button" class="m-btn m-btn-danger m-btn-text m-btn-icon-xs" [attr.aria-label]="'Supprimer ' + row.id">
            <i class="mi mi-trash-1" aria-hidden="true"></i>
          </button>
        </ng-template>
      </m-table>`,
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
  args: { data: [], emptyTitle: 'Aucune commande', emptyIcon: 'mi mi-bag-1' },
};
