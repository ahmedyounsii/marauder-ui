import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ImageComponent } from './image.component';

const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 12 8"><rect width="12" height="8" fill="#bae6fd"/><circle cx="9" cy="2" r="1" fill="#fde047"/><path d="M0 8l4-5 3 4 2-2 3 3z" fill="#059669"/></svg>`,
)}`;

type ImageArgs = {
  src: string;
  alt: string;
  width: string;
  caption: string;
  preview: boolean;
  downloadable: boolean;
};

const meta: Meta<ImageArgs> = {
  title: 'Display/Image',
  component: ImageComponent,
  decorators: [moduleMetadata({ imports: [ImageComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Image that opens on the whole screen with `preview`. There: the wheel, a double click or + and - zoom, R turns, the pointer moves the zoomed image, and Escape closes.',
      },
    },
  },
  args: {
    src: PICTURE,
    alt: 'Mountains under the sun',
    width: '300px',
    caption: 'The view from the office',
    preview: true,
    downloadable: true,
  },
  render: (args) => ({
    props: args,
    template: `
      <m-image [src]="src" [alt]="alt" [width]="width" [caption]="caption" [preview]="preview"
        [downloadable]="downloadable" />`,
  }),
};
export default meta;
type Story = StoryObj<ImageArgs>;

export const Playground: Story = {};
/** When the image can't be loaded. */
export const Missing: Story = { args: { src: 'data:image/png;base64,none', width: '200px' } };
