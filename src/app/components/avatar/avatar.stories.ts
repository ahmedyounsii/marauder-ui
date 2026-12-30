import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import {
  AvatarComponent,
  AvatarGroupComponent,
  type AvatarShape,
  type AvatarSize,
} from './avatar.component';

const SIZES: AvatarSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];
const PHOTO =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#f97316"/><circle cx="40" cy="32" r="14" fill="#fff7ed"/><rect x="16" y="52" width="48" height="28" rx="14" fill="#fff7ed"/></svg>',
  );

type AvatarArgs = { image: string; name: string; icon: string; size: AvatarSize; shape: AvatarShape };

const meta: Meta<AvatarArgs> = {
  title: 'Display/Avatar',
  component: AvatarComponent,
  subcomponents: { AvatarGroupComponent },
  decorators: [moduleMetadata({ imports: [AvatarComponent, AvatarGroupComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'A picture, else the initials of the name on a color picked from the name, else an icon. A broken picture falls back to the initials. With a `name`, screen readers read it; without one the avatar is decorative.',
      },
    },
  },
  argTypes: {
    size: { control: 'inline-radio', options: SIZES },
    shape: { control: 'inline-radio', options: ['circle', 'square'] },
  },
  args: { image: '', name: 'Amira Ben Salah', icon: 'mi mi-user-1', size: 'lg', shape: 'circle' },
  render: (args) => ({
    props: args,
    template: `<m-avatar [image]="image" [name]="name" [icon]="icon" [size]="size" [shape]="shape" />`,
  }),
};
export default meta;
type Story = StoryObj<AvatarArgs>;

export const Playground: Story = {};
export const Image: Story = { args: { image: PHOTO } };
/** The picture does not load: the initials take its place. */
export const BrokenImage: Story = { args: { image: '/missing.jpg' } };
export const Icon: Story = { args: { name: '' } };
export const Square: Story = { args: { shape: 'square', name: 'Atelier Sfax' } };

export const Sizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { sizes: SIZES },
    template: `
      <div style="display:flex;align-items:center;gap:12px">
        @for (size of sizes; track size) { <m-avatar [size]="size" name="Karim Haddad" /> }
      </div>`,
  }),
};

/** Each name keeps its color. */
export const Colors: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    props: { names: ['Amira Ben Salah', 'Karim Haddad', 'Leila Trabelsi', 'Youssef Gharbi', 'Sana Jaziri', 'Omar Mejri'] },
    template: `
      <div style="display:flex;gap:12px">
        @for (name of names; track name) { <m-avatar [name]="name" /> }
      </div>`,
  }),
};

export const Group: Story = {
  parameters: { controls: { disable: true } },
  render: () => ({
    template: `
      <m-avatar-group aria-label="Équipe du projet" [extra]="4" extraLabel="4 autres personnes">
        <m-avatar name="Amira Ben Salah" />
        <m-avatar name="Karim Haddad" />
        <m-avatar name="Leila Trabelsi" />
        <m-avatar name="Youssef Gharbi" />
      </m-avatar-group>`,
  }),
};
