import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../button/button.component';
import { TagComponent } from '../tag/tag.component';
import { CardComponent } from './card.component';

const PICTURE =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#e0e7ff"/><circle cx="250" cy="50" r="24" fill="#fde68a"/><path d="M0 180 L110 70 L190 150 L240 110 L320 180 Z" fill="#6366f1"/></svg>',
  );

type CardArgs = { title: string; subtitle: string; headingLevel: number };

const meta: Meta<CardArgs> = {
  title: 'Display/Card',
  component: CardComponent,
  decorators: [moduleMetadata({ imports: [CardComponent, ButtonComponent, TagComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'A box for one item. Slots: `[cardMedia]` (picture on top), `[cardHeader]` (next to the title), the body, `[cardFooter]` (buttons on the end side).',
      },
    },
  },
  args: { title: 'Hoodie', subtitle: 'Organic cotton, 6 colors', headingLevel: 3 },
  render: (args) => ({
    props: { ...args, picture: PICTURE },
    template: `
      <m-card style="max-width:320px" [title]="title" [subtitle]="subtitle" [headingLevel]="headingLevel">
        <img cardMedia [src]="picture" alt="" style="height:160px" />
        <m-tag cardHeader variant="success" size="xs">New</m-tag>
        A thick, soft hoodie to print your design on.
        <div cardFooter>
          <m-button severity="secondary" variant="outlined" size="sm">Details</m-button>
          <m-button size="sm" icon="mi mi-cart-add">Add</m-button>
        </div>
      </m-card>`,
  }),
};
export default meta;
type Story = StoryObj<CardArgs>;

export const Playground: Story = {};

export const TextOnly: Story = {
  render: (args) => ({
    props: args,
    template: `
      <m-card style="max-width:360px" title="Delivery" subtitle="2 to 4 days">
        Delivery is free from 150 TND, anywhere in Tunisia.
      </m-card>`,
  }),
};

export const Grid: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { picture: PICTURE, items: ['T-shirt', 'Cap', 'Tote bag'] },
    template: `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px">
        @for (item of items; track item) {
          <m-card [title]="item" subtitle="From 29 TND">
            <img cardMedia [src]="picture" alt="" style="height:120px" />
            <div cardFooter><m-button size="sm" block>Customize</m-button></div>
          </m-card>
        }
      </div>`,
  }),
};
