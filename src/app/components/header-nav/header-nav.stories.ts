import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { AvatarComponent } from '../avatar/avatar.component';
import { BreadcrumbComponent } from '../breadcrumb/breadcrumb.component';
import { ButtonComponent } from '../button/button.component';
import { HeaderNavComponent, type HeaderNavItem } from './header-nav.component';

const ITEMS: HeaderNavItem[] = [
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
  { label: 'Reports', icon: 'mi mi-bar-chart-1' },
  { label: 'Billing', icon: 'mi mi-card-1', disabled: true },
];

type HeaderNavArgs = {
  items: HeaderNavItem[];
  active: string;
  align: string;
  itemClick: unknown;
};

const meta: Meta<HeaderNavArgs> = {
  title: 'Navigation/HeaderNav',
  component: HeaderNavComponent,
  decorators: [
    moduleMetadata({
      imports: [HeaderNavComponent, AvatarComponent, BreadcrumbComponent, ButtonComponent],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Main navigation at the top of the page, where it stays on scroll. The items with `items` open a menu. On mobile (900px and less), all of them are in a drawer, behind a button. The logo, what is next to it and the end of the header are templates: `<ng-template #logo>`, `<ng-template #left let-mobile>` and `<ng-template #actions let-mobile>`. Without `items`, `#left` takes the free space. `--m-header-nav-align` places the items: `flex-start`, `center` or `flex-end`.',
      },
    },
  },
  argTypes: {
    align: {
      name: '--m-header-nav-align',
      control: 'inline-radio',
      options: ['flex-start', 'center', 'flex-end'],
    },
  },
  args: { items: ITEMS, active: 'Home', align: 'flex-start', itemClick: fn() },
  render: (args) => ({
    props: args,
    template: `
      <div style="min-height:300px;border:var(--m-global-border)">
        <m-header-nav [style.--m-header-nav-align]="align" [items]="items" [(active)]="active"
          (itemClick)="itemClick($event)">
          <ng-template #logo><strong style="font-size:18px">marauder ui</strong></ng-template>
          <ng-template #actions let-mobile>
            <m-button severity="secondary" variant="text" iconOnly icon="mi mi-bell-1" ariaLabel="Notifications" />
            <m-avatar />
            @if (!mobile) {
              <span>Sam Martin</span>
            }
          </ng-template>
        </m-header-nav>
        <div style="padding:24px">{{ active }}</div>
      </div>`,
  }),
};
export default meta;
type Story = StoryObj<HeaderNavArgs>;

export const Playground: Story = {};

/** The button opens the items in a drawer. The ones under another item open in place. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile2', isRotated: false } },
};

export const Centered: Story = { args: { align: 'center' } };

/** Without `items`, `#left` takes the free space: here with a breadcrumb. */
export const Left: Story = {
  render: () => ({
    props: {
      path: [{ label: 'Shop', href: '#', icon: 'mi mi-shop-1' }, { label: 'Orders' }],
    },
    template: `
      <m-header-nav>
        <ng-template #logo><strong style="font-size:18px">marauder ui</strong></ng-template>
        <ng-template #left><m-breadcrumb [items]="path" /></ng-template>
        <ng-template #actions><m-avatar /></ng-template>
      </m-header-nav>`,
  }),
};

/** With an `href`, the items are links. For the Angular router, call `event.preventDefault()` in `(itemClick)` and navigate. */
export const Links: Story = {
  args: {
    active: '#/orders',
    items: [
      { label: 'Home', href: '#/' },
      { label: 'Orders', href: '#/orders' },
      { label: 'Help', href: 'https://example.com', target: '_blank' },
    ],
  },
};
