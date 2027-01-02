import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  viewChild,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

export type ViewerImage = {
  src: string;
  // What it shows, for the screen readers
  alt: string;
  // Text under the image
  caption?: string;
};

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 5;
const ZOOM_STEP = 1.25;

type Look = { zoom: number; turn: number; x: number; y: number };
const START: Look = { zoom: 1, turn: 0, x: 0, y: 0 };

// Images on the whole screen, above the page: to zoom with the buttons, the wheel or a double click, to
// turn, and to move with the pointer once zoomed. m-image and m-gallery open it; on its own, give it
// [images], [(index)] and [(open)].
// Keyboard: left / right, + and -, 0 for the first size, R turns, Escape closes.
@Component({
  selector: 'm-image-viewer',
  imports: [UiTranslatePipe],
  templateUrl: './image-viewer.component.html',
  styleUrls: ['../../shared/base.scss', './image-viewer.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageViewerComponent {
  readonly open = model(false);
  readonly images = input<readonly ViewerImage[]>([]);
  readonly index = model(0);
  // Button to keep the image. Images of other sites open in a tab instead
  readonly downloadable = input(false, { transform: booleanAttribute });

  private readonly document = inject(DOCUMENT);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly image = computed((): ViewerImage | undefined => this.images()[this.index()]);
  // Starts again with each image
  protected readonly look = linkedSignal<unknown, Look>({
    source: () => [this.open(), this.index()],
    computation: () => START,
  });
  protected readonly transform = computed(() => {
    const { x, y, zoom, turn } = this.look();
    return `translate(${x}px, ${y}px) scale(${zoom}) rotate(${turn}deg)`;
  });
  protected readonly canZoomIn = computed(() => this.look().zoom < MAX_ZOOM);
  protected readonly canZoomOut = computed(() => this.look().zoom > MIN_ZOOM);
  // The pointer moves the image
  private grab: { id: number; x: number; y: number } | null = null;
  // The press was on the image, or moved it: the click doesn't close
  private moved = false;

  constructor() {
    afterRenderEffect((onCleanup) => {
      const dialog = this.dialog().nativeElement;
      if (!this.open()) {
        if (dialog.open) dialog.close();
        return;
      }
      if (!dialog.open) dialog.showModal();
      // The page can't scroll while open
      const { body } = this.document;
      const overflow = body.style.overflow;
      body.style.overflow = 'hidden';
      onCleanup(() => (body.style.overflow = overflow));
    });
  }

  protected zoom(factor: number) {
    this.look.update((look) => {
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, look.zoom * factor));
      // Centered again when everything is in view
      if (zoom <= 1) return { ...look, zoom, x: 0, y: 0 };
      const change = zoom / look.zoom;
      return { ...look, zoom, x: look.x * change, y: look.y * change };
    });
  }

  protected zoomIn() {
    this.zoom(ZOOM_STEP);
  }

  protected zoomOut() {
    this.zoom(1 / ZOOM_STEP);
  }

  protected turn(degrees: number) {
    this.look.update((look) => ({ ...look, turn: look.turn + degrees }));
  }

  protected onDoubleClick() {
    if (this.look().zoom === 1) this.zoom(2);
    else this.look.update((look) => ({ ...START, turn: look.turn }));
  }

  // Around the ends
  protected go(step: number) {
    const count = this.images().length;
    if (count > 1) this.index.set((this.index() + step + count) % count);
  }

  protected close() {
    this.open.set(false);
  }

  protected onWheel(event: WheelEvent) {
    event.preventDefault();
    if (event.deltaY) this.zoom(event.deltaY < 0 ? 1.1 : 1 / 1.1);
  }

  protected onPointerDown(event: PointerEvent) {
    this.moved = false;
    if (event.button || this.look().zoom <= 1) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.grab = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  protected onPointerMove(event: PointerEvent) {
    const { grab } = this;
    if (grab?.id !== event.pointerId) return;
    const x = event.clientX - grab.x;
    const y = event.clientY - grab.y;
    if (x || y) this.moved = true;
    this.grab = { id: grab.id, x: event.clientX, y: event.clientY };
    this.look.update((look) => ({ ...look, x: look.x + x, y: look.y + y }));
  }

  protected onPointerUp() {
    this.grab = null;
  }

  // Around the image
  protected onStageClick(event: MouseEvent) {
    if (event.target === event.currentTarget && !this.moved) this.close();
    this.moved = false;
  }

  protected onKeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const rtl = getComputedStyle(this.dialog().nativeElement).direction === 'rtl';
    const actions: Record<string, () => void> = {
      ArrowLeft: () => this.go(rtl ? 1 : -1),
      ArrowRight: () => this.go(rtl ? -1 : 1),
      '+': () => this.zoomIn(),
      '=': () => this.zoomIn(),
      '-': () => this.zoomOut(),
      '0': () => this.look.set(START),
      r: () => this.turn(90),
      R: () => this.turn(90),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  // Escape: the browser would close it on its own, the open state stays in charge
  protected onCancel(event: Event) {
    event.preventDefault();
    this.close();
  }
}
