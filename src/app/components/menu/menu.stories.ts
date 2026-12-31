import { signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../button/button.component';
import { TableCellDirective, TableComponent, type TableColumn } from '../table/table.component';
import type { MenuItem } from './menu-panel.component';
import { ContextMenuDirective, MenuComponent, MenuTriggerDirective } from './menu.component';

type MenuArgs = { items: MenuItem[]; ariaLabel: string; offset: number };

const ITEMS: MenuItem[] = [
  { label: 'Edit', icon: 'mi mi-edit-1', shortcut: 'Ctrl+E' },
  { label: 'Duplicate', icon: 'mi mi-copy' },
  {
    label: 'Export',
    icon: 'mi mi-download-1',
    items: [
      { label: 'PDF' },
      { label: 'Excel' },
      { label: 'Others', items: [{ label: 'CSV' }, { label: 'JSON' }] },
    ],
  },
  { label: 'Archive', icon: 'mi mi-bag-1', disabled: true },
  { separator: true },
  { label: 'Delete', icon: 'mi mi-trash-1', danger: true },
];

const meta: Meta<MenuArgs> = {
  title: 'Overlays/Menu',
  component: MenuComponent,
  decorators: [
    moduleMetadata({
      imports: [
        ButtonComponent,
        MenuComponent,
        MenuTriggerDirective,
        ContextMenuDirective,
        TableComponent,
        TableCellDirective,
      ],
    }),
  ],
  parameters: {
    docs: {
      story: { inline: false, height: '320px' },
      description: {
        component:
          'Menu of actions. `items` holds its entries: a `label`, an `icon`, a `command` to call or a `href`, and `items` for a submenu. `[mMenuTrigger]="menu"` opens it from a button, `[mContextMenu]="menu"` with a right click.',
      },
    },
  },
  args: { items: ITEMS, ariaLabel: 'Actions', offset: 4 },
  render: (args) => ({
    props: { ...args, last: signal('none') },
    template: `
      <m-button severity="secondary" variant="outlined" icon="mi mi-chevron-down" iconPos="right" [mMenuTrigger]="menu">Actions</m-button>
      <m-menu #menu [items]="items" [ariaLabel]="ariaLabel" [offset]="offset" (itemClick)="last.set($event.item.label ?? '')" />
      <p style="margin-top:12px;font-size:14px">Last action: {{ last() }}</p>`,
  }),
};
export default meta;
type Story = StoryObj<MenuArgs>;

export const Playground: Story = {};

/** `mContextMenu`: a right click, or Shift + F10 on what has the focus. */
export const ContextMenu: Story = {
  render: (args) => ({
    props: { ...args, last: signal('none') },
    template: `
      <div [mContextMenu]="menu" tabindex="0" style="display:grid;place-items:center;height:160px;border:1px dashed var(--m-surface-300)">Right-click here</div>
      <m-menu #menu [items]="items" [ariaLabel]="ariaLabel" (itemClick)="last.set($event.item.label ?? '')" />
      <p style="margin-top:12px;font-size:14px">Last action: {{ last() }}</p>`,
  }),
};

/** `checked`: options that are on or off. The app changes them in `command`. */
export const Checked: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const grid = signal(true);
    const rulers = signal(false);
    return {
      props: {
        items: () => [
          { label: 'Grid', checked: grid(), command: () => grid.update((on) => !on) },
          { label: 'Rulers', checked: rulers(), command: () => rulers.update((on) => !on) },
        ],
      },
      template: `
        <m-button severity="secondary" [mMenuTrigger]="menu">View</m-button>
        <m-menu #menu [items]="items()" ariaLabel="View" />`,
    };
  },
};

/** One menu for all the rows of a table: `toggle($event)`, after setting the row. */
export const RowActions: Story = {
  parameters: { controls: { disable: true } },
  render: (args) => {
    const columns: TableColumn[] = [
      { field: 'id', title: 'Order' },
      { field: 'product', title: 'Product' },
      { field: 'actions', title: 'Actions', align: 'right' },
    ];
    return {
      props: {
        ...args,
        columns,
        rows: [
          { id: 'ORD-1042', product: 'Vintage T-shirt' },
          { id: 'ORD-1041', product: 'Hoodie' },
        ],
        row: null,
        last: signal('none'),
      },
      template: `
        <m-table [config]="columns" [data]="rows" ariaLabel="Orders">
          <ng-template mTableCell="actions" let-order="row">
            <m-button severity="secondary" variant="text" size="xs" iconOnly icon="mi mi-menu-dots"
              [ariaLabel]="'Actions of ' + order.id" (click)="row = order; menu.toggle($event)" />
          </ng-template>
        </m-table>
        <m-menu #menu [items]="items" ariaLabel="Actions" (itemClick)="last.set($event.item.label + ' ' + row.id)" />
        <p style="margin-top:12px;font-size:14px">Last action: {{ last() }}</p>`,
    };
  },
};
