import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../button/button.component';
import { BottomDrawerComponent } from './bottom-drawer.component';

type BottomDrawerArgs = {
  open: boolean;
  mobileOnly: boolean;
  closeOnEscape: boolean;
  blockScroll: boolean;
};

const meta: Meta<BottomDrawerArgs> = {
  title: 'Overlays/BottomDrawer',
  component: BottomDrawerComponent,
  decorators: [moduleMetadata({ imports: [BottomDrawerComponent, ButtonComponent] })],
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  args: { open: false, mobileOnly: false, closeOnEscape: true, blockScroll: true },
  render: (args) => ({
    props: args,
    template: `
      <m-button (click)="open = true">Ouvrir les filtres</m-button>
      @if (open) {
        <m-bottom-drawer #drawer ariaLabel="Filtres" [mobileOnly]="mobileOnly" [closeOnEscape]="closeOnEscape"
          [blockScroll]="blockScroll" (doClose)="open = false">
          <strong drawerHeader style="display:block;padding-bottom:10px">Filtres</strong>
          <p style="padding-bottom:16px">Glissez la poignée vers le bas pour fermer.</p>
          <m-button drawerFooter block (click)="drawer.close()">Appliquer</m-button>
        </m-bottom-drawer>
      }`,
  }),
};
export default meta;
type Story = StoryObj<BottomDrawerArgs>;

export const Playground: Story = {};
export const Open: Story = { args: { open: true } };
