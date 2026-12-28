import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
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
  decorators: [moduleMetadata({ imports: [DrawerComponent] })],
  parameters: { docs: { story: { inline: false, height: '460px' } } },
  argTypes: { position: { control: 'inline-radio', options: ['left', 'right'] } },
  args: { open: false, position: 'right', closeOnEscape: true, blockScroll: true },
  render: (args) => ({
    props: args,
    template: `
      <button type="button" class="m-btn" (click)="open = true"><i class="mi mi-cart-1" aria-hidden="true"></i><span>Ouvrir le panier</span></button>
      @if (open) {
        <m-drawer #drawer ariaLabel="Panier" [position]="position" [closeOnEscape]="closeOnEscape"
          [blockScroll]="blockScroll" (doClose)="open = false">
          <strong drawerHeader>Mon panier</strong>
          <p>2 t-shirts personnalisés</p>
          <button drawerFooter type="button" class="m-btn m-btn-block" (click)="drawer.close()"><span>Commander</span></button>
        </m-drawer>
      }`,
  }),
};
export default meta;
type Story = StoryObj<DrawerArgs>;

export const Playground: Story = {};
export const OpenRight: Story = { args: { open: true } };
export const OpenLeft: Story = { args: { open: true, position: 'left' } };
