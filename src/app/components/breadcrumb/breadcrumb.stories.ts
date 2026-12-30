import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { BreadcrumbComponent, type BreadcrumbItem } from './breadcrumb.component';

const ITEMS: BreadcrumbItem[] = [
  { label: 'Accueil', href: '#', icon: 'mi mi-home-1', iconOnly: true },
  { label: 'Boutique', href: '#' },
  { label: 'Vêtements', href: '#' },
  { label: 'Sweats', href: '#' },
  { label: 'Sweat à capuche bio' },
];

type BreadcrumbArgs = { items: BreadcrumbItem[]; max: number; separator: string; itemClick: () => void };

const meta: Meta<BreadcrumbArgs> = {
  title: 'Navigation/Breadcrumb',
  component: BreadcrumbComponent,
  decorators: [moduleMetadata({ imports: [BreadcrumbComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Where the page sits. The last item is the current page (`aria-current="page"`). Links are plain `<a href>`: with the Angular router, call `event.preventDefault()` in `(itemClick)` and navigate. `max` folds the middle items behind a "…" button.',
      },
    },
  },
  args: { items: ITEMS, max: 0, separator: 'mi mi-chevron-right', itemClick: fn() as never },
  render: (args) => ({
    props: { ...args, onClick: (e: { event: Event }) => { e.event.preventDefault(); args.itemClick(); } },
    template: `<m-breadcrumb [items]="items" [max]="max" [separator]="separator" (itemClick)="onClick($event)" />`,
  }),
};
export default meta;
type Story = StoryObj<BreadcrumbArgs>;

export const Playground: Story = {};
/** Only the first and the last 2 items; "…" shows the others. */
export const Folded: Story = { args: { max: 3 } };
export const Separator: Story = { args: { separator: 'mi mi-arrow-right' } };
