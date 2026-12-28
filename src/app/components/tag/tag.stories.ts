import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { TagComponent, type TagDisplay, type TagSize, type TagVariant } from './tag.component';

const VARIANTS: TagVariant[] = [
  'neutral', 'outlined', 'primary', 'soft', 'accent', 'contrast', 'success', 'info', 'warning', 'danger', 'help',
];
const SIZES: TagSize[] = ['xs', 'sm', 'md', 'lg'];

type TagArgs = {
  label: string;
  variant: TagVariant;
  display: TagDisplay;
  size: TagSize;
  icon: string;
  uppercase: boolean;
};

const meta: Meta<TagArgs> = {
  title: 'Display/Tag',
  component: TagComponent,
  decorators: [moduleMetadata({ imports: [TagComponent] })],
  argTypes: {
    variant: { control: 'select', options: [...VARIANTS, 'glass'] },
    display: { control: 'inline-radio', options: ['filled', 'dot'] },
    size: { control: 'inline-radio', options: SIZES },
  },
  args: { label: 'Nouveau', variant: 'primary', display: 'filled', size: 'md', icon: 'mi mi-flash', uppercase: false },
  render: (args) => ({
    props: args,
    template: `<m-tag [variant]="variant" [display]="display" [size]="size" [icon]="icon" [uppercase]="uppercase">{{ label }}</m-tag>`,
  }),
};
export default meta;
type Story = StoryObj<TagArgs>;

export const Playground: Story = {};

export const Variants: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { variants: VARIANTS },
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        @for (variant of variants; track variant) { <m-tag [variant]="variant">{{ variant }}</m-tag> }
      </div>`,
  }),
};

export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { sizes: SIZES },
    template: `
      <div style="display:flex;align-items:center;gap:8px">
        @for (size of sizes; track size) { <m-tag variant="soft" [size]="size">{{ size }}</m-tag> }
      </div>`,
  }),
};

/** A plain tag with a dot on its left, colored by the variant. */
export const Dot: Story = {
  args: { label: 'Livrée', variant: 'success', display: 'dot', icon: '' },
};

export const DotVariants: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { variants: VARIANTS },
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        @for (variant of variants; track variant) { <m-tag display="dot" [variant]="variant">{{ variant }}</m-tag> }
      </div>`,
  }),
};

export const DotSizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { sizes: SIZES },
    template: `
      <div style="display:flex;align-items:center;gap:8px">
        @for (size of sizes; track size) { <m-tag display="dot" variant="info" [size]="size">{{ size }}</m-tag> }
      </div>`,
  }),
};

/** Order statuses, as in a table or a list. */
export const DotStatuses: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <m-tag display="dot" variant="warning">En attente</m-tag>
        <m-tag display="dot" variant="info">Impression</m-tag>
        <m-tag display="dot" variant="help">En livraison</m-tag>
        <m-tag display="dot" variant="success">Livrée</m-tag>
        <m-tag display="dot" variant="danger">Annulée</m-tag>
      </div>`,
  }),
};

/** `--m-tag-dot-color` sets any other color. */
export const DotCustomColor: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `<m-tag display="dot" style="--m-tag-dot-color: #d946ef">Édition limitée</m-tag>`,
  }),
};
