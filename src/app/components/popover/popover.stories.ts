import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../button/button.component';
import { HeaderThemeComponent } from '../header-theme/header-theme.component';
import { PopoverComponent } from './popover.component';

type Size = string | number | null;
type PopoverArgs = {
  offset: number;
  matchWidth: boolean;
  autoFocus: boolean;
  paddingContent: Size;
  paddingContentX: Size;
  paddingContentY: Size;
};

const meta: Meta<PopoverArgs> = {
  title: 'Overlays/Popover',
  component: PopoverComponent,
  decorators: [moduleMetadata({ imports: [ButtonComponent, PopoverComponent, HeaderThemeComponent] })],
  parameters: { docs: { story: { inline: false, height: '260px' } } },
  argTypes: {
    paddingContent: { control: 'text' },
    paddingContentX: { control: 'text' },
    paddingContentY: { control: 'text' },
  },
  args: {
    offset: 10,
    matchWidth: false,
    autoFocus: true,
    paddingContent: null,
    paddingContentX: null,
    paddingContentY: null,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-button severity="secondary" variant="outlined" icon="mi mi-chevron-down" iconPos="right" (click)="menu.toggle($event)">My account</m-button>
      <m-popover #menu [offset]="offset" [matchWidth]="matchWidth" [autoFocus]="autoFocus"
        [paddingContent]="paddingContent" [paddingContentX]="paddingContentX" [paddingContentY]="paddingContentY">
        <div style="display:grid;gap:4px;justify-items:start">
          <m-button severity="secondary" variant="text" size="sm" icon="mi mi-user-1" (click)="menu.hide()">My profile</m-button>
          <m-button severity="secondary" variant="text" size="sm" icon="mi mi-bag-1" (click)="menu.hide()">My orders</m-button>
        </div>
      </m-popover>`,
  }),
};
export default meta;
type Story = StoryObj<PopoverArgs>;

export const Playground: Story = {};

/** `paddingContent`, `paddingContentX` and `paddingContentY` replace the default padding. */
export const PaddingContent: Story = { args: { paddingContentX: 24, paddingContentY: 8 } };

/** The app's appearance menu: a popover on desktop, a bottom drawer on mobile. */
export const ThemeMenu: Story = {
  parameters: { controls: { disable: true }, docs: { story: { height: '460px' } } },
  render: () => ({ template: '<m-header-theme />' }),
};
