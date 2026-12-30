import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { CardComponent } from '../card/card.component';
import { CarouselComponent, CarouselItemComponent } from './carousel.component';

const COLORS = ['#6366f1', '#f97316', '#22c55e', '#ec4899', '#0ea5e9', '#eab308'];
const slide = (color: string, index: number) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220"><rect width="400" height="220" fill="${color}"/><text x="200" y="125" font-size="48" font-family="sans-serif" fill="white" text-anchor="middle">${index + 1}</text></svg>`,
  );
const SLIDES = COLORS.map((color, i) => ({ src: slide(color, i), alt: `Collection ${i + 1}` }));

type CarouselArgs = {
  numVisible: number;
  numVisibleMobile: number;
  loop: boolean;
  autoplay: number;
  showIndicators: boolean;
  showNavigators: boolean;
};

const meta: Meta<CarouselArgs> = {
  title: 'Display/Carousel',
  component: CarouselComponent,
  subcomponents: { CarouselItemComponent },
  decorators: [moduleMetadata({ imports: [CarouselComponent, CarouselItemComponent, CardComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'Slides in a row, `numVisible` at a time, with arrows, dots and swipe. `autoplay` (ms) pauses while the pointer or the focus is on it, and has a pause button. The hidden slides are out of the Tab order. Keyboard: the left and right arrows on the slides turn them.',
      },
    },
  },
  args: { numVisible: 1, numVisibleMobile: 1, loop: false, autoplay: 0, showIndicators: true, showNavigators: true },
  render: (args) => ({
    props: { ...args, slides: SLIDES },
    template: `
      <m-carousel style="max-width:560px" [numVisible]="numVisible" [numVisibleMobile]="numVisibleMobile" [loop]="loop"
        [autoplay]="autoplay" [showIndicators]="showIndicators" [showNavigators]="showNavigators" ariaLabel="Nouvelles collections">
        @for (slide of slides; track slide.src) {
          <m-carousel-item><img [src]="slide.src" [alt]="slide.alt" style="display:block;width:100%" /></m-carousel-item>
        }
      </m-carousel>`,
  }),
};
export default meta;
type Story = StoryObj<CarouselArgs>;

export const Playground: Story = {};
export const Autoplay: Story = { args: { autoplay: 3000, loop: true } };

/** Three cards at a time, one on phones. */
export const Cards: Story = {
  args: { numVisible: 3 },
  render: (args) => ({
    props: { ...args, slides: SLIDES },
    template: `
      <m-carousel [numVisible]="numVisible" ariaLabel="Produits">
        @for (slide of slides; track slide.src; let i = $index) {
          <m-carousel-item>
            <m-card [title]="'Produit ' + (i + 1)" subtitle="À partir de 29 DT">
              <img cardMedia [src]="slide.src" alt="" style="height:120px" />
            </m-card>
          </m-carousel-item>
        }
      </m-carousel>`,
  }),
};
