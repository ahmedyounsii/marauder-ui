import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { LoaderMaskComponent } from './loader-mask.component';

type LoaderArgs = { text: string; opaque: boolean };

const meta: Meta<LoaderArgs> = {
  title: 'Overlays/LoaderMask',
  component: LoaderMaskComponent,
  decorators: [moduleMetadata({ imports: [LoaderMaskComponent] })],
  parameters: {
    docs: {
      story: { inline: false, height: '320px' },
      description: {
        component:
          'Full screen mask. In an app, mount it once with `@if (loader.visible())` and drive it with `LoaderService`: `await loader.during(promise)`.',
      },
    },
  },
  args: { text: '', opaque: false },
  render: (args) => ({
    props: args,
    template: `<m-loader-mask [text]="text" [opaque]="opaque" />`,
  }),
};
export default meta;
type Story = StoryObj<LoaderArgs>;

export const Playground: Story = {};
export const WithText: Story = { args: { text: 'Préparation de votre commande...' } };
