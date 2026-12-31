import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { ButtonComponent } from '../button/button.component';
import { CardComponent } from '../card/card.component';
import { TagComponent } from '../tag/tag.component';
import {
  CarouselComponent,
  CarouselItemComponent,
  type CarouselNavPos,
  type CarouselResponsive,
} from './carousel.component';

const COLORS = ['#6366f1', '#f97316', '#22c55e', '#ec4899', '#0ea5e9', '#eab308'];
const slide = (color: string, index: number) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220"><rect width="400" height="220" fill="${color}"/><text x="200" y="125" font-size="48" font-family="sans-serif" fill="white" text-anchor="middle">${index + 1}</text></svg>`,
  );
const SLIDES = COLORS.map((color, i) => ({ src: slide(color, i), alt: `Collection ${i + 1}` }));

const PICTURE =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#e0e7ff"/><circle cx="250" cy="50" r="24" fill="#fde68a"/><path d="M0 180 L110 70 L190 150 L240 110 L320 180 Z" fill="#6366f1"/></svg>',
  );
const PRODUCTS = [
  {
    name: 'Hoodie',
    details: 'Organic cotton, 6 colors',
    text: 'A thick, soft hoodie to print your design on.',
    isNew: true,
  },
  {
    name: 'T-shirt',
    details: 'Organic cotton, 12 colors',
    text: 'A light t-shirt for every day.',
    isNew: false,
  },
  {
    name: 'Cap',
    details: 'One size, 4 colors',
    text: 'An adjustable cap to embroider with your logo.',
    isNew: true,
  },
  {
    name: 'Tote bag',
    details: 'Recycled cotton',
    text: 'A strong bag with long handles.',
    isNew: false,
  },
  {
    name: 'Mug',
    details: 'Ceramic, 330 ml',
    text: 'A mug that keeps its colors in the dishwasher.',
    isNew: false,
  },
  {
    name: 'Notebook',
    details: 'A5, 120 pages',
    text: 'A hardcover notebook with your design on it.',
    isNew: true,
  },
];

const NAV_POS: CarouselNavPos[] = [
  'sides',
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

type CarouselArgs = {
  numVisible: number;
  numVisibleMobile: number;
  numScroll: number;
  responsiveConfig: CarouselResponsive[];
  loop: boolean;
  autoplay: number;
  showIndicators: boolean;
  showNavigators: boolean;
  navPos: CarouselNavPos;
  navigatorsOnSlide: boolean;
};

const meta: Meta<CarouselArgs> = {
  title: 'Display/Carousel',
  component: CarouselComponent,
  subcomponents: { CarouselItemComponent },
  decorators: [
    moduleMetadata({
      imports: [
        CarouselComponent,
        CarouselItemComponent,
        CardComponent,
        ButtonComponent,
        TagComponent,
      ],
    }),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Slides in a row, `numVisible` at a time, with arrows, dots, swipe on touch screens and drag with the mouse, `numScroll` slides at a time. `responsiveConfig` sets both numbers for the screens up to a `width` in pixels: the smallest one that holds the screen applies. `navPos` puts the arrows on the sides, or together above or below the slides; `bottom-center` takes the place of the dots. They are outside the slides, or over them with `navigatorsOnSlide`; `--m-carousel-nav-radius` rounds them (`50%`: circles). `autoplay` (ms) pauses while the pointer or the focus is on it, and has a pause button. The hidden slides are out of the Tab order. Keyboard: the left and right arrows on the slides turn them.',
      },
    },
  },
  argTypes: {
    navPos: { control: 'select', options: NAV_POS },
  },
  args: {
    numVisible: 3,
    numVisibleMobile: 1,
    numScroll: 1,
    responsiveConfig: [],
    loop: false,
    autoplay: 0,
    showIndicators: true,
    showNavigators: true,
    navPos: 'sides',
    navigatorsOnSlide: false,
  },
  render: (args) => ({
    props: { ...args, slides: SLIDES },
    template: `
      <m-carousel [numVisible]="numVisible" [numVisibleMobile]="numVisibleMobile" [loop]="loop"
        [numScroll]="numScroll" [responsiveConfig]="responsiveConfig"
        [autoplay]="autoplay" [showIndicators]="showIndicators" [showNavigators]="showNavigators"
        [navPos]="navPos" [navigatorsOnSlide]="navigatorsOnSlide" ariaLabel="New collections">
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

/** Resize the page: 4 slides, 3 up to 700px, 2 up to 600px, 1 up to 480px. A swipe passes as many. */
export const Responsive: Story = {
  args: {
    numVisible: 4,
    numScroll: 4,
    responsiveConfig: [
      { width: 700, numVisible: 3, numScroll: 3 },
      { width: 600, numVisible: 2, numScroll: 2 },
      { width: 480, numVisible: 1, numScroll: 1 },
    ],
  },
};

/** Every place of the arrows. `bottom-center` has no dots. */
export const NavPositions: Story = {
  argTypes: { navPos: { control: false } },
  render: (args) => ({
    props: { ...args, slides: SLIDES, places: NAV_POS },
    template: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:40px 32px">
        @for (place of places; track place) {
          <div style="min-width:0">
            <div style="margin-bottom:12px;font-weight:600">{{ place }}</div>
            <m-carousel [navPos]="place" [numVisible]="numVisible" [numVisibleMobile]="numVisibleMobile" [loop]="loop"
              [numScroll]="numScroll" [responsiveConfig]="responsiveConfig"
              [autoplay]="autoplay" [showIndicators]="showIndicators" [showNavigators]="showNavigators"
              [navigatorsOnSlide]="navigatorsOnSlide" [ariaLabel]="'Collections, ' + place">
              @for (slide of slides; track slide.src) {
                <m-carousel-item><img [src]="slide.src" [alt]="slide.alt" style="display:block;width:100%" /></m-carousel-item>
              }
            </m-carousel>
          </div>
        }
      </div>`,
  }),
};

/** The arrows over the slides, instead of outside them. */
export const ArrowsOnSlideSides: Story = { args: { navigatorsOnSlide: true } };

/** Full cards, as many as the screen can hold: 3, 2 up to 900px, 1 up to 640px. With `loop`, the arrows go from the last cards to the first. */
export const Cards: Story = {
  args: {
    numVisible: 3,
    numScroll: 3,
    loop: true,
    responsiveConfig: [
      { width: 900, numVisible: 2, numScroll: 1 },
      { width: 640, numVisible: 1, numScroll: 1 },
    ],
  },
  render: (args) => ({
    props: { ...args, picture: PICTURE, products: PRODUCTS },
    template: `
      <m-carousel [numVisible]="numVisible" [numVisibleMobile]="numVisibleMobile" [loop]="loop"
        [numScroll]="numScroll" [responsiveConfig]="responsiveConfig"
        [autoplay]="autoplay" [showIndicators]="showIndicators" [showNavigators]="showNavigators"
        [navPos]="navPos" [navigatorsOnSlide]="navigatorsOnSlide" ariaLabel="Products">
        @for (product of products; track product.name) {
          <m-carousel-item>
            <m-card style="height:100%" [title]="product.name" [subtitle]="product.details">
              <img cardMedia [src]="picture" alt="" style="height:160px" />
              @if (product.isNew) {
                <m-tag cardHeader variant="success" size="xs">New</m-tag>
              }
              {{ product.text }}
              <div cardFooter>
                <m-button severity="secondary" variant="outlined" size="sm">Details</m-button>
                <m-button size="sm" icon="mi mi-cart-add">Add</m-button>
              </div>
            </m-card>
          </m-carousel-item>
        }
      </m-carousel>`,
  }),
};
