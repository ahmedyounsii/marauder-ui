import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { TableComponent } from '../table/table.component';
import { PaginatorComponent } from './paginator.component';

type PaginatorArgs = {
  first: number;
  rows: number;
  totalRecords: number;
  pageLinkSize: number;
  rowsPerPageOptions: number[] | null;
  showPageLinks: boolean;
  showFirstLastIcon: boolean;
  showCurrentPageReport: boolean;
  currentPageReportTemplate: string;
  showJumpToPageDropdown: boolean;
  showJumpToPageInput: boolean;
  alwaysShow: boolean;
  onPageChange: (event: unknown) => void;
};

const meta: Meta<PaginatorArgs> = {
  title: 'Display/Paginator',
  component: PaginatorComponent,
  decorators: [moduleMetadata({ imports: [PaginatorComponent, TableComponent] })],
  args: {
    first: 0,
    rows: 10,
    totalRecords: 120,
    pageLinkSize: 5,
    rowsPerPageOptions: null,
    showPageLinks: true,
    showFirstLastIcon: true,
    showCurrentPageReport: false,
    currentPageReportTemplate: '',
    showJumpToPageDropdown: false,
    showJumpToPageInput: false,
    alwaysShow: true,
    onPageChange: fn(),
  },
  render: (args) => ({
    props: args,
    template: `
      <m-paginator [(first)]="first" [(rows)]="rows" [totalRecords]="totalRecords" [pageLinkSize]="pageLinkSize"
        [rowsPerPageOptions]="rowsPerPageOptions" [showPageLinks]="showPageLinks"
        [showFirstLastIcon]="showFirstLastIcon" [showCurrentPageReport]="showCurrentPageReport"
        [currentPageReportTemplate]="currentPageReportTemplate" [showJumpToPageDropdown]="showJumpToPageDropdown"
        [showJumpToPageInput]="showJumpToPageInput" [alwaysShow]="alwaysShow" (pageChange)="onPageChange($event)" />`,
  }),
};
export default meta;
type Story = StoryObj<PaginatorArgs>;

export const Playground: Story = {};

export const RowsPerPage: Story = { args: { rowsPerPageOptions: [10, 20, 50] } };

/** `{first}`, `{last}`, `{rows}`, `{currentPage}`, `{totalPages}` and `{totalRecords}`. */
export const Report: Story = {
  args: {
    showCurrentPageReport: true,
    currentPageReportTemplate: '{first} à {last} sur {totalRecords}',
    rowsPerPageOptions: [10, 20, 50],
  },
};

export const JumpToPage: Story = { args: { showJumpToPageInput: true } };
export const JumpToPageDropdown: Story = { args: { showJumpToPageDropdown: true } };

/** Only the arrows and the page: for the small places. */
export const Compact: Story = {
  args: { showPageLinks: false, showFirstLastIcon: false, showCurrentPageReport: true },
};

/** Under a table: `data.slice(first, first + rows)`. */
export const WithTable: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: {
      position: 0,
      size: 5,
      config: [
        { field: 'id', title: 'Commande', icon: 'mi mi-cart-1' },
        { field: 'total', title: 'Total', type: 'currency', currency: 'TND' },
      ],
      orders: Array.from({ length: 42 }, (_, i) => ({
        id: `CMD-${1042 - i}`,
        total: 40 + ((i * 37) % 160),
      })),
    },
    template: `
      <m-table [config]="config" [data]="orders.slice(position, position + size)" ariaLabel="Commandes" locale="fr-TN" />
      <m-paginator [(first)]="position" [(rows)]="size" [totalRecords]="orders.length" [rowsPerPageOptions]="[5, 10, 20]" />`,
  }),
};
