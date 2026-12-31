import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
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
  untracked,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

// Place of the arrows. sides: one on each side · the others: together, above or below the slides
// (left and right are mirrored in right-to-left pages). bottom-center takes the place of the dots
export type CarouselNavPos =
  | 'sides'
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

// Slides on the screens up to [width] pixels wide
export type CarouselResponsive = {
  width: number;
  // Slides shown at a time
  numVisible: number;
  // Slides passed by a swipe, a drag or an arrow; [numScroll] of the carousel by default
  numScroll?: number;
};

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
      /* A swipe doesn't fly over several stops */
      scroll-snap-stop: always;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    'aria-roledescription': 'slide',
    '[attr.aria-label]': 'label()',
    '[style.scroll-snap-align]': "carousel.isStop(index()) ? null : 'none'",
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

// Slides in a row, [numVisible] at a time: arrows, dots, swipe on touch screens
// and drag with the mouse, [numScroll] slides at a time.
// [responsiveConfig] changes both numbers with the width of the screen:
// [{ width: 1024, numVisible: 2, numScroll: 2 }, { width: 640, numVisible: 1 }]
// [(value)] is the index of the first slide shown. [autoplay] (milliseconds) turns the slides on
// its own, pauses while the pointer or the focus is on the carousel, and has a pause button.
// Keyboard: Tab reaches the buttons; on the slides, the left and right arrows turn them.
@Component({
  selector: 'm-carousel',
  imports: [NgTemplateOutlet, UiTranslatePipe],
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
  // Slides passed by a swipe, a drag or an arrow: never more than the ones shown
  readonly numScroll = input(1, { transform: numberAttribute });
  // The smallest width that holds the screen applies; the inputs above on wider screens
  readonly responsiveConfig = input<CarouselResponsive[]>([]);
  // After the last slide, the next one is the first
  readonly loop = input(false, { transform: booleanAttribute });
  // Milliseconds between two slides; 0: no autoplay
  readonly autoplay = input(0, { transform: numberAttribute });
  readonly showIndicators = input(true, { transform: booleanAttribute });
  readonly showNavigators = input(true, { transform: booleanAttribute });
  readonly navPos = input<CarouselNavPos>('sides');
  // Arrows over the slides instead of outside them
  readonly navigatorsOnSlide = input(false, { transform: booleanAttribute });
  // "Carousel" in the current language by default
  readonly ariaLabel = input('');

  readonly items = contentChildren(CarouselItemComponent);
  protected readonly language = inject(LanguageService);
  private track = viewChild.required<ElementRef<HTMLElement>>('track');

  private readonly screenWidth = signal(Infinity);
  private readonly responsive = computed(() =>
    this.responsiveConfig()
      .filter(({ width }) => this.screenWidth() <= width)
      .reduce<CarouselResponsive | null>((a, b) => (a && a.width <= b.width ? a : b), null),
  );
  protected readonly visible = computed(() =>
    Math.max(
      1,
      this.responsive()?.numVisible ??
        (this.screenWidth() <= 640 ? this.numVisibleMobile() : this.numVisible()),
    ),
  );
  private readonly scrolled = computed(() =>
    Math.max(
      1,
      Math.min(
        Math.floor(this.responsive()?.numScroll ?? this.numScroll()),
        Math.floor(this.visible()),
      ),
    ),
  );
  // Indexes of the first slide where the carousel stops: one dot each
  protected readonly dots = computed(() => {
    const last = Math.max(0, Math.ceil(this.items().length - this.visible()));
    const stops: number[] = [];
    for (let index = 0; index < last; index += this.scrolled()) stops.push(index);
    return [...stops, last];
  });
  protected readonly positions = computed(() => this.dots().length);
  // Where the template puts the arrows; over the slides, 'top' holds the bottom ones too
  protected readonly navPlace = computed(() => {
    if (!this.showNavigators() || this.positions() < 2) return null;
    if (this.navPos() === 'sides') return 'sides';
    return this.navPos().startsWith('bottom') && !this.navigatorsOnSlide() ? 'bottom' : 'top';
  });
  protected readonly showDots = computed(
    () =>
      this.showIndicators() &&
      this.positions() > 1 &&
      !(this.showNavigators() && this.navPos() === 'bottom-center'),
  );
  // The stop that shows the value
  protected readonly stop = computed(() => this.stopOf(this.value()));
  protected readonly canPrevious = computed(() => this.loop() || this.value() > 0);
  protected readonly canNext = computed(() => this.loop() || this.value() < this.dots().at(-1)!);

  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  // Stopped by the pause button, until the play button
  protected readonly stopped = signal(false);
  protected readonly playing = computed(
    () => this.autoplay() > 0 && !this.stopped() && !this.hovered() && !this.focused(),
  );
  // Scrolled by the code: the scroll events don't change the value meanwhile
  private scrolling = false;

  // Dragged with the mouse. Touch screens scroll the track by themselves
  protected readonly dragging = signal(false);
  protected readonly noSnap = signal(false);
  private press: { x: number; scrollLeft: number; moved: number } | null = null;
  private snapTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => clearTimeout(this.snapTimer));
    afterNextRender(() => {
      const onResize = () => this.screenWidth.set(innerWidth);
      onResize();
      addEventListener('resize', onResize);
      destroyRef.onDestroy(() => removeEventListener('resize', onResize));
      this.scrollTo(this.value(), false);
    });

    // Another number of slides: lines the current one up again
    let layout = '';
    afterRenderEffect(() => {
      const next = `${this.visible()} ${this.scrolled()}`;
      if (next === layout) return;
      const first = !layout;
      layout = next;
      untracked(() => {
        if (first || !this.items().length) return;
        this.value.set(this.stop());
        this.scrollTo(this.value(), false);
      });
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

  isStop(index: number): boolean {
    return this.dots().includes(index);
  }

  // The last stop before the slide, or on it
  private stopOf(index: number): number {
    return this.dots().filter((stop) => stop <= index).at(-1) ?? 0;
  }

  protected step(direction: 1 | -1, wrap = this.loop()) {
    const stops = this.dots();
    const value = this.value();
    const next =
      direction > 0 ? stops.find((stop) => stop > value) : stops.filter((stop) => stop < value).at(-1);
    if (next !== undefined) this.goTo(next);
    else if (wrap) this.goTo(direction > 0 ? 0 : stops.at(-1)!);
  }

  // Shows the slide, with the ones that share its stop
  goTo(index: number) {
    this.value.set(this.stopOf(index));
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
    // Not scrollBy(): it would halt at the stops on the way
    track.scrollTo({
      left: track.scrollLeft + offset,
      behavior: smooth && !reduce ? 'smooth' : 'auto',
    });
    setTimeout(() => (this.scrolling = false), smooth ? 500 : 0);
  }

  // Swiped or scrolled by hand: the slide nearest to the start becomes the value
  protected onScroll() {
    if (this.scrolling || this.dragging()) return;
    this.value.set(this.nearest());
  }

  // The stop nearest to the start of the track
  private nearest(): number {
    const track = this.track().nativeElement;
    const rtl = getComputedStyle(track).direction === 'rtl';
    const trackBox = track.getBoundingClientRect();
    let nearest = 0;
    let distance = Infinity;
    for (const index of this.dots()) {
      const box = track.children[index]?.getBoundingClientRect();
      if (!box) continue;
      const gap = Math.abs(rtl ? box.right - trackBox.right : box.left - trackBox.left);
      if (gap < distance) {
        distance = gap;
        nearest = index;
      }
    }
    return nearest;
  }

  protected onPointerDown(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || event.button !== 0 || this.positions() < 2) return;
    // The fields inside a slide keep their own mouse selection
    if ((event.target as Element).closest('input, textarea, select, [contenteditable]')) return;
    this.press = { x: event.clientX, scrollLeft: this.track().nativeElement.scrollLeft, moved: 0 };
  }

  protected onPointerMove(event: PointerEvent) {
    if (!this.press) return;
    // Released outside, before the drag started
    if (!(event.buttons & 1)) return this.onPointerEnd();
    const track = this.track().nativeElement;
    this.press.moved = event.clientX - this.press.x;
    if (!this.dragging()) {
      // A few pixels are still a click
      if (Math.abs(this.press.moved) < 5) return;
      clearTimeout(this.snapTimer);
      this.dragging.set(true);
      this.noSnap.set(true);
      track.setPointerCapture(event.pointerId);
      getSelection()?.removeAllRanges();
    }
    track.scrollLeft = this.press.scrollLeft - this.press.moved;
  }

  // Goes to the nearest stop, or to the next one after a short drag
  protected onPointerEnd() {
    const moved = this.press?.moved ?? 0;
    this.press = null;
    if (!this.dragging()) return;
    this.dragging.set(false);

    // The click sent at the end of the drag doesn't open the links of the slide
    const track = this.track().nativeElement;
    const stopClick = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    track.addEventListener('click', stopClick, { capture: true, once: true });
    setTimeout(() => track.removeEventListener('click', stopClick, { capture: true }));

    const nearest = this.nearest();
    if (nearest === this.value() && Math.abs(moved) > 40) {
      const rtl = getComputedStyle(track).direction === 'rtl';
      this.step(moved < 0 !== rtl ? 1 : -1);
    } else {
      this.goTo(nearest);
    }
    this.snapTimer = setTimeout(() => this.noSnap.set(false), 500);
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
