import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { CardComponent } from '../card/card.component';
import { TagComponent } from '../tag/tag.component';
import { TimelineComponent, type TimelineItem } from './timeline.component';

const ORDER: TimelineItem[] = [
  { title: 'Ordered', description: 'Paid by card', date: '15 Oct, 10:30' },
  { title: 'Processing', description: 'The warehouse prepares the parcel', date: '15 Oct, 14:00' },
  { title: 'Shipped', description: 'Handed over to the carrier', date: '16 Oct, 09:15' },
  { title: 'Delivered', description: 'Left at the front door', date: '18 Oct, 11:45' },
];

const ICONS: TimelineItem[] = [
  { ...ORDER[0], icon: 'mi mi-cart-1', severity: 'info' },
  { ...ORDER[1], icon: 'mi mi-settings-1', severity: 'warn' },
  { ...ORDER[2], icon: 'mi mi-delivery', color: 'var(--m-violet-500)' },
  { ...ORDER[3], icon: 'mi mi-tick', severity: 'success' },
];

const meta: Meta<TimelineComponent> = {
  title: 'Display/Timeline',
  component: TimelineComponent,
  decorators: [moduleMetadata({ imports: [TimelineComponent, CardComponent, TagComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Events in order along a line: the history of an order, the activity of an account. The date of an item is on the other side of the line, and `align` chooses the side of the contents.',
      },
    },
  },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    align: { control: 'inline-radio', options: ['start', 'end', 'alternate'] },
  },
  args: {
    items: ORDER,
    orientation: 'vertical',
    align: 'start',
    ariaLabel: 'History of the order',
  },
};
export default meta;
type Story = StoryObj<TimelineComponent>;

export const Playground: Story = {};

/** `icon` replaces the dot. `severity` or `color` (any CSS color) gives its color. */
export const Icons: Story = { args: { items: ICONS } };

/** The colors work on the dots too. */
export const Colors: Story = {
  args: { items: ICONS.map((item) => ({ ...item, icon: undefined })) },
};

export const End: Story = { args: { align: 'end' } };

export const Alternate: Story = { args: { items: ICONS, align: 'alternate' } };

/** The items share the width. Under `--m-timeline-item-min-width` each, they scroll. */
export const Horizontal: Story = { args: { items: ICONS, orientation: 'horizontal' } };

export const HorizontalAlternate: Story = {
  args: { orientation: 'horizontal', align: 'alternate' },
};

export const WithoutDates: Story = {
  args: { items: ORDER.map(({ title, description }) => ({ title, description })) },
};

/** `#item` replaces the title and the description, `#opposite` the date and `#marker` the dot. */
export const Templates: Story = {
  render: (args) => ({
    props: args,
    template: `
      <m-timeline [items]="items" [orientation]="orientation" [align]="align" [ariaLabel]="ariaLabel">
        <ng-template #marker let-index="index">
          <strong aria-hidden="true">{{ index + 1 }}</strong>
        </ng-template>
        <ng-template #opposite let-item><m-tag>{{ item.date }}</m-tag></ng-template>
        <ng-template #item let-item>
          <m-card><strong>{{ item.title }}</strong><p>{{ item.description }}</p></m-card>
        </ng-template>
      </m-timeline>`,
  }),
};

/** With the variables of the component. */
export const Customized: Story = {
  render: (args) => ({
    props: args,
    template: `
      <m-timeline [items]="items" [orientation]="orientation" [align]="align" [ariaLabel]="ariaLabel"
        style="--m-timeline-gap: 40px; --m-timeline-dot-size: 16px; --m-timeline-line-color: var(--m-primary-500); --m-timeline-line-gap: 0px" />`,
  }),
};
