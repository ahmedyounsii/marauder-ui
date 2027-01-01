import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { GalleryComponent, type GalleryImage } from './gallery.component';

const picture = (sky: string, hill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 12 9"><rect width="12" height="9" fill="${sky}"/><circle cx="9" cy="2" r="1" fill="#fff"/><path d="M0 9l4-5 3 4 2-2 3 3z" fill="${hill}"/></svg>`,
  )}`;

const IMAGES: GalleryImage[] = [
  { src: picture('#bae6fd', '#059669'), alt: 'Hills in the morning', caption: 'Morning' },
  { src: picture('#fed7aa', '#b45309'), alt: 'Hills in the evening', caption: 'Evening' },
  { src: picture('#1e293b', '#334155'), alt: 'Hills at night', caption: 'Night' },
  { src: picture('#e2e8f0', '#94a3b8'), alt: 'Hills in the snow' },
];

type GalleryArgs = {
  index: number;
  layout: 'single' | 'grid';
  thumbnails: 'bottom' | 'top' | 'left' | 'right' | 'none';
  preview: boolean;
  downloadable: boolean;
};

const meta: Meta<GalleryArgs> = {
  title: 'Display/Gallery',
  component: GalleryComponent,
  decorators: [moduleMetadata({ imports: [GalleryComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Images to browse, one at a time with their thumbnails, or all at once with `layout="grid"`. A click opens the whole screen, as `m-image`. In the thumbnails, the arrows and Home / End change the image.',
      },
    },
  },
  argTypes: {
    layout: { control: 'inline-radio', options: ['single', 'grid'] },
    thumbnails: { control: 'inline-radio', options: ['bottom', 'top', 'left', 'right', 'none'] },
  },
  args: { index: 0, layout: 'single', thumbnails: 'bottom', preview: true, downloadable: false },
  render: (args) => ({
    props: { ...args, images: IMAGES },
    template: `
      <m-gallery style="max-width:520px" ariaLabel="Views" [images]="images" [layout]="layout"
        [thumbnails]="thumbnails" [preview]="preview" [downloadable]="downloadable" [(index)]="index" />`,
  }),
};
export default meta;
type Story = StoryObj<GalleryArgs>;

export const Playground: Story = {};
export const OnTheLeft: Story = { args: { thumbnails: 'left' } };
export const Grid: Story = { args: { layout: 'grid' } };
