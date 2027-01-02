import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { AvatarComponent } from '../avatar/avatar.component';
import { SidebarComponent, type SidebarItem } from './sidebar.component';

const ITEMS: SidebarItem[] = [
  { label: 'Home', icon: 'mi mi-home-1' },
  { label: 'Orders', icon: 'mi mi-cart-1' },
  { label: 'Messages', icon: 'mi mi-chat-1' },
  { label: 'Documents', icon: 'mi mi-file-1' },
  { label: 'Reports', icon: 'mi mi-bar-chart-1' },
  { label: 'Billing', icon: 'mi mi-card-1', disabled: true },
];

type SidebarArgs = {
  items: SidebarItem[];
  active: string;
  collapsed: boolean;
  expandOnHover: boolean;
  iconTile: boolean;
  showSearch: boolean;
  itemClick: unknown;
};

const meta: Meta<SidebarArgs> = {
  title: 'Navigation/Sidebar',
  component: SidebarComponent,
  decorators: [moduleMetadata({ imports: [SidebarComponent, AvatarComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Main menu on the side of the page. The button of the header collapses it to the icons, or to the first letter of the items without one. The logo and the bottom section are templates: `<ng-template #logo>` and `<ng-template #footer let-collapsed>`. It is as tall as the window: `--m-sidebar-height` changes it.',
      },
    },
  },
  args: {
    items: ITEMS,
    active: 'Home',
    collapsed: false,
    expandOnHover: true,
    iconTile: false,
    showSearch: true,
    itemClick: fn(),
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="display:flex;border:var(--m-global-border)">
        <m-sidebar style="--m-sidebar-height:500px" [items]="items" [(active)]="active" [(collapsed)]="collapsed"
          [expandOnHover]="expandOnHover" [iconTile]="iconTile" [showSearch]="showSearch" (itemClick)="itemClick($event)">
          <ng-template #logo><strong style="font-size:18px">marauder ui</strong></ng-template>
          <ng-template #footer let-collapsed>
            <div style="display:flex;align-items:center;gap:10px;white-space:nowrap">
              <m-avatar size="sm" />
              @if (!collapsed) {
                <span>Sam Martin</span>
              }
            </div>
          </ng-template>
        </m-sidebar>
        <div style="flex:1;padding:24px">{{ active }}</div>
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<SidebarArgs>;

export const Playground: Story = {};

/** `[(collapsed)]`: the mouse opens it over the page, which doesn't move, except from the header, and the button keeps it open. With `[expandOnHover]="false"`, the name of an item is in a tooltip instead. */
export const Collapsed: Story = { args: { collapsed: true } };

export const WithoutSearch: Story = { args: { showSearch: false } };

/** `[iconTile]="true"`: the icons are small `m-icon`. The `color` of an item is the one of its icon, with or without tiles: any CSS color, the primary one by default in a tile. */
export const IconTile: Story = {
  args: {
    iconTile: true,
    items: [
      { label: 'Home', icon: 'mi mi-home-1' },
      { label: 'Orders', icon: 'mi mi-cart-1', color: 'var(--m-orange-500)' },
      { label: 'Messages', icon: 'mi mi-chat-1', color: 'var(--m-blue-500)' },
      {
        label: 'Documents',
        icon: 'mi mi-file-1',
        color: 'var(--m-violet-500)',
        items: [
          { label: 'Invoices', icon: 'mi mi-receipt-bill-1', color: 'var(--m-teal-500)' },
          { label: 'Quotes', icon: 'mi mi-file-edit', color: 'var(--m-pink-500)' },
        ],
      },
      { label: 'Reports' },
    ],
  },
};

/** `items` in an item: a click opens and closes them. The ones around the current item are open. The search looks at all the levels. */
export const Nested: Story = {
  args: {
    active: 'Pending',
    items: [
      { label: 'Home', icon: 'mi mi-home-1' },
      {
        label: 'Orders',
        icon: 'mi mi-cart-1',
        items: [
          { label: 'Pending', icon: 'mi mi-clock-1' },
          { label: 'Delivered', icon: 'mi mi-delivery' },
          {
            label: 'Returns',
            icon: 'mi mi-undo-1',
            items: [
              { label: 'Refunded', icon: 'mi mi-hand-money' },
              { label: 'Refused', icon: 'mi mi-close-circle' },
            ],
          },
        ],
      },
      {
        label: 'Documents',
        icon: 'mi mi-file-1',
        items: [
          { label: 'Invoices', icon: 'mi mi-receipt-bill-1' },
          { label: 'Quotes', icon: 'mi mi-file-edit' },
        ],
      },
      { label: 'Reports', icon: 'mi mi-bar-chart-1' },
    ],
  },
};

/** With an `href`, the items are links. For the Angular router, call `event.preventDefault()` in `(itemClick)` and navigate. */
export const Links: Story = {
  args: {
    active: '#/orders',
    items: [
      { label: 'Home', icon: 'mi mi-home-1', href: '#/' },
      { label: 'Orders', icon: 'mi mi-cart-1', href: '#/orders' },
      {
        label: 'Help',
        icon: 'mi mi-question-circle',
        href: 'https://example.com',
        target: '_blank',
      },
    ],
  },
};
