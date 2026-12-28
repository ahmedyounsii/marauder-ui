import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { HeaderThemeComponent } from '../header-theme/header-theme.component';
import { PopoverComponent } from './popover.component';

type PopoverArgs = Pick<PopoverComponent, 'offset' | 'matchWidth' | 'autoFocus'>;

const meta: Meta<PopoverArgs> = {
  title: 'Overlays/Popover',
  component: PopoverComponent,
  decorators: [moduleMetadata({ imports: [PopoverComponent, HeaderThemeComponent] })],
  parameters: { docs: { story: { inline: false, height: '260px' } } },
  args: { offset: 10, matchWidth: false, autoFocus: true },
  render: (args) => ({
    props: args,
    template: `
      <button type="button" class="m-btn m-btn-secondary m-btn-outlined" (click)="menu.toggle($event)">
        <span>Mon compte</span><i class="mi mi-chevron-down" aria-hidden="true"></i>
      </button>
      <m-popover #menu [offset]="offset" [matchWidth]="matchWidth" [autoFocus]="autoFocus">
        <div style="display:grid;gap:4px;justify-items:start">
          <button type="button" class="m-btn m-btn-secondary m-btn-text m-btn-sm" (click)="menu.hide()"><i class="mi mi-user-1" aria-hidden="true"></i><span>Mon profil</span></button>
          <button type="button" class="m-btn m-btn-secondary m-btn-text m-btn-sm" (click)="menu.hide()"><i class="mi mi-bag-1" aria-hidden="true"></i><span>Mes commandes</span></button>
        </div>
      </m-popover>`,
  }),
};
export default meta;
type Story = StoryObj<PopoverArgs>;

export const Playground: Story = {};

/** The app's appearance menu: a popover on desktop, a bottom drawer on mobile. */
export const ThemeMenu: Story = {
  parameters: { controls: { disable: true }, docs: { story: { height: '460px' } } },
  render: () => ({ template: '<m-header-theme />' }),
};
