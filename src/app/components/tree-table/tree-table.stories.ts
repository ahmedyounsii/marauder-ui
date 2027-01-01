import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { type TableColumn, TableCellDirective } from '../table/table.component';
import type { TreeKey, TreeSelectionMode } from '../tree/tree.component';
import { TreeTableComponent, type TreeTableNode } from './tree-table.component';

const COLUMNS: TableColumn[] = [
  { field: 'name', title: 'Name', sortable: true },
  { field: 'owner', title: 'Owner', sortable: true },
  { field: 'budget', title: 'Budget', type: 'currency', currency: 'EUR', sortable: true },
  {
    field: 'status',
    title: 'Status',
    type: 'tag',
    tags: {
      active: { label: 'Active', variant: 'success' },
      paused: { label: 'Paused', variant: 'warning' },
    },
  },
];

const NODES: TreeTableNode[] = [
  {
    key: 'web',
    data: { name: 'Website', owner: 'Amy', budget: 42000, status: 'active' },
    children: [
      { key: 'web-design', data: { name: 'Design', owner: 'Anna', budget: 12000, status: 'active' } },
      {
        key: 'web-code',
        data: { name: 'Development', owner: 'Elwin', budget: 30000, status: 'active' },
        children: [
          { key: 'web-front', data: { name: 'Frontend', owner: 'Elwin', budget: 18000, status: 'active' } },
          { key: 'web-back', data: { name: 'Backend', owner: 'Ivan', budget: 12000, status: 'paused' } },
        ],
      },
    ],
  },
  {
    key: 'app',
    data: { name: 'Mobile app', owner: 'Onyama', budget: 65000, status: 'paused' },
    children: [
      { key: 'app-ios', data: { name: 'iOS', owner: 'Asiya', budget: 35000, status: 'paused' } },
      { key: 'app-android', data: { name: 'Android', owner: 'Asiya', budget: 30000, status: 'paused' } },
    ],
  },
  { key: 'brand', data: { name: 'Brand', owner: 'Anna', budget: 8000, status: 'active' } },
];

type TreeTableArgs = {
  selectionMode: TreeSelectionMode;
  search: string;
  striped: boolean;
  selection: TreeKey[];
  expandedKeys: TreeKey[];
  nodeSelect: () => void;
};

const meta: Meta<TreeTableArgs> = {
  title: 'Display/TreeTable',
  component: TreeTableComponent,
  decorators: [moduleMetadata({ imports: [TreeTableComponent, TableCellDirective] })],
  parameters: {
    docs: {
      description: {
        component:
          'Table whose rows open on other rows. `config` is the one of `m-table`, and each node gives its row in `data`. A sort orders the rows inside each parent, and `search` keeps the parents of what it finds. Keyboard: up / down, right opens, left closes or goes to the parent, Home / End, Enter or Space selects.',
      },
    },
  },
  argTypes: {
    selectionMode: { control: 'inline-radio', options: ['none', 'single', 'multiple', 'checkbox'] },
  },
  args: {
    selectionMode: 'none',
    search: '',
    striped: false,
    selection: [],
    expandedKeys: ['web'],
    nodeSelect: fn() as never,
  },
  render: (args) => ({
    props: { ...args, config: COLUMNS, nodes: NODES },
    template: `
      <m-tree-table ariaLabel="Projects" [config]="config" [nodes]="nodes" [search]="search" [striped]="striped"
        [selectionMode]="selectionMode" [(selection)]="selection" [(expandedKeys)]="expandedKeys"
        (nodeSelect)="nodeSelect()" />`,
  }),
};
export default meta;
type Story = StoryObj<TreeTableArgs>;

export const Playground: Story = {};
/** A parent ticks all its children. */
export const Checkboxes: Story = {
  args: { selectionMode: 'checkbox', selection: ['web-front'], expandedKeys: ['web', 'web-code'] },
};
export const Search: Story = { args: { search: 'asiya' } };
