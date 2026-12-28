import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../button/button.component';
import { DrawerComponent } from './drawer.component';

type DrawerArgs = {
  open: boolean;
  position: 'left' | 'right';
  closeOnEscape: boolean;
  blockScroll: boolean;
};

const meta: Meta<DrawerArgs> = {
  title: 'Overlays/Drawer',
  component: DrawerComponent,
  decorators: [moduleMetadata({ imports: [ButtonComponent, DrawerComponent] })],
  parameters: { docs: { story: { inline: false, height: '460px' } } },
  argTypes: { position: { control: 'inline-radio', options: ['left', 'right'] } },
  args: { open: false, position: 'right', closeOnEscape: true, blockScroll: true },
  render: (args) => ({
    props: args,
    template: `
      <m-button icon="mi mi-cart-1" (click)="open = true">Ouvrir le panier</m-button>
      @if (open) {
        <m-drawer #drawer ariaLabel="Panier" [position]="position" [closeOnEscape]="closeOnEscape"
          [blockScroll]="blockScroll" (doClose)="open = false">
          <strong drawerHeader>Mon panier</strong>
          <p>2 t-shirts personnalisés</p>
          <m-button drawerFooter block (click)="drawer.close()">Commander</m-button>
        </m-drawer>
      }`,
  }),
};
export default meta;
type Story = StoryObj<DrawerArgs>;

export const Playground: Story = {};
export const OpenRight: Story = { args: { open: true } };
export const OpenLeft: Story = { args: { open: true, position: 'left' } };
