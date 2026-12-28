import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ThemePanelComponent } from './theme-panel.component';

const meta: Meta<ThemePanelComponent> = {
  title: 'Foundations/Theme Panel',
  component: ThemePanelComponent,
  decorators: [moduleMetadata({ imports: [ThemePanelComponent] })],
  parameters: {
    controls: { disable: true },
    docs: {
      description: {
        component:
          'Pick the mode, the primary color and the surface color of the whole app. `ThemeService` applies the choices and remembers them. Here, the Storybook toolbar follows the panel.',
      },
    },
  },
  render: () => ({ template: '<m-theme-panel />' }),
};
export default meta;
type Story = StoryObj<ThemePanelComponent>;

export const Playground: Story = {};

/** `--m-theme-panel-width: 100%` fills its container. */
export const FullWidth: Story = {
  render: () => ({ template: '<m-theme-panel style="--m-theme-panel-width: 100%" />' }),
};
