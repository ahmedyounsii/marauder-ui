import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

// One slide of m-carousel: a picture, a card, a product...
@Component({
  selector: 'm-carousel-item',
  template: '<ng-content />',
  styleUrl: '../../shared/base.scss',
  styles: `
    :host {
      flex: 0 0 calc((100% - (var(--m-carousel-visible) - 1) * var(--m-carousel-gap)) / var(--m-carousel-visible));
      min-width: 0;
      scroll-snap-align: start;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    'aria-roledescription': 'slide',
    '[attr.aria-label]': 'label()',
    '[attr.aria-hidden]': 'carousel.isVisible(index()) ? null : true',
    '[attr.inert]': 'carousel.isVisible(index()) ? null : ""',
  },
})
export class CarouselItemComponent {
  protected readonly carousel = inject<CarouselComponent>(forwardRef(() => CarouselComponent));
  private readonly language = inject(LanguageService);
  readonly index = computed(() => this.carousel.items().indexOf(this));
  // "2 of 5"
  protected readonly label = computed(() =>
    this.language.t('carousel.slide', { index: this.index() + 1, total: this.carousel.items().length }),
  );
}

// Slides in a row, [numVisible] at a time: arrows, dots, and swipe / scroll on touch screens.
// [(value)] is the index of the first slide shown. [autoplay] (milliseconds) turns the slides on
// its own, pauses while the pointer or the focus is on the carousel, and has a pause button.
// Keyboard: Tab reaches the buttons; on the slides, the left and right arrows turn them.
@Component({
  selector: 'm-carousel',
  imports: [UiTranslatePipe],
  templateUrl: './carousel.component.html',
  styleUrls: ['../../shared/base.scss', './carousel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    'aria-roledescription': 'carousel',
    '[attr.aria-label]': "ariaLabel() || language.t('carousel.label')",
    '[style.--m-carousel-visible]': 'visible()',
    '(pointerenter)': 'hovered.set(true)',
    '(pointerleave)': 'hovered.set(false)',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class CarouselComponent {
  readonly value = model(0);
  // Slides shown at a time
  readonly numVisible = input(1, { transform: numberAttribute });
  // Slides shown at a time on screens narrower than 640px
  readonly numVisibleMobile = input(1, { transform: numberAttribute });
  // After the last slide, the next one is the first
  readonly loop = input(false, { transform: booleanAttribute });
  // Milliseconds between two slides; 0: no autoplay
  readonly autoplay = input(0, { transform: numberAttribute });
  readonly showIndicators = input(true, { transform: booleanAttribute });
  readonly showNavigators = input(true, { transform: booleanAttribute });
  // "Carousel" in the current language by default
  readonly ariaLabel = input('');

  readonly items = contentChildren(CarouselItemComponent);
  protected readonly language = inject(LanguageService);
  private track = viewChild.required<ElementRef<HTMLElement>>('track');

  private readonly mobile = signal(false);
  protected readonly visible = computed(() =>
    Math.max(1, this.mobile() ? this.numVisibleMobile() : this.numVisible()),
  );
  // Positions of the first slide: one dot each
  protected readonly positions = computed(() =>
    Math.max(1, this.items().length - this.visible() + 1),
  );
  protected readonly dots = computed(() => [...Array(this.positions()).keys()]);
  protected readonly canPrevious = computed(() => this.loop() || this.value() > 0);
  protected readonly canNext = computed(() => this.loop() || this.value() < this.positions() - 1);

  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  // Stopped by the pause button, until the play button
  protected readonly stopped = signal(false);
  protected readonly playing = computed(
    () => this.autoplay() > 0 && !this.stopped() && !this.hovered() && !this.focused(),
  );
  // Scrolled by the code: the scroll events don't change the value meanwhile
  private scrolling = false;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const query = matchMedia('(max-width: 640px)');
      this.mobile.set(query.matches);
      const onChange = (event: MediaQueryListEvent) => this.mobile.set(event.matches);
      query.addEventListener('change', onChange);
      destroyRef.onDestroy(() => query.removeEventListener('change', onChange));
      this.scrollTo(this.value(), false);
    });

    effect((onCleanup) => {
      if (!this.playing()) return;
      const timer = setInterval(() => this.step(1, true), this.autoplay());
      onCleanup(() => clearInterval(timer));
    });
  }

  isVisible(index: number): boolean {
    return index >= this.value() && index < this.value() + this.visible();
  }

  protected step(direction: 1 | -1, wrap = this.loop()) {
    const positions = this.positions();
    let next = this.value() + direction;
    if (next < 0 || next >= positions) {
      if (!wrap) return;
      next = (next + positions) % positions;
    }
    this.goTo(next);
  }

  goTo(index: number) {
    this.value.set(Math.max(0, Math.min(index, this.positions() - 1)));
    this.scrollTo(this.value());
  }

  // Lines the slide up with the start of the track (the right side in right-to-left pages)
  private scrollTo(index: number, smooth = true) {
    const track = this.track().nativeElement;
    const slide = track.children[index] as HTMLElement | undefined;
    if (!slide) return;
    const rtl = getComputedStyle(track).direction === 'rtl';
    const trackBox = track.getBoundingClientRect();
    const slideBox = slide.getBoundingClientRect();
    const offset = rtl ? slideBox.right - trackBox.right : slideBox.left - trackBox.left;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.scrolling = true;
    track.scrollBy({ left: offset, behavior: smooth && !reduce ? 'smooth' : 'auto' });
    setTimeout(() => (this.scrolling = false), smooth ? 500 : 0);
  }

  // Swiped or scrolled by hand: the slide nearest to the start becomes the value
  protected onScroll() {
    if (this.scrolling) return;
    const track = this.track().nativeElement;
    const rtl = getComputedStyle(track).direction === 'rtl';
    const trackBox = track.getBoundingClientRect();
    let nearest = 0;
    let distance = Infinity;
    [...track.children].forEach((child, index) => {
      const box = child.getBoundingClientRect();
      const gap = Math.abs(rtl ? box.right - trackBox.right : box.left - trackBox.left);
      if (gap < distance) {
        distance = gap;
        nearest = index;
      }
    });
    this.value.set(Math.min(nearest, this.positions() - 1));
  }

  protected onTrackKeydown(event: KeyboardEvent) {
    const rtl = getComputedStyle(this.track().nativeElement).direction === 'rtl';
    const moves: Record<string, 1 | -1> = {
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.step(move);
  }

  // Still inside the carousel: keeps the autoplay paused
  protected onFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (!next || !(event.currentTarget as HTMLElement).contains(next)) this.focused.set(false);
  }
}
