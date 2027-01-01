import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { focusByArrow } from '../../shared/a11y/keyboard';
import { ImageViewerComponent, type ViewerImage } from '../image/image-viewer.component';

export type GalleryImage = ViewerImage & {
  // Small version for the list, the image itself by default
  thumbnail?: string;
};

// An image at a time, with the small ones to pick the next: the photos of a product, of a house.
// layout="grid" shows them all at once instead. A click opens the whole screen, unless [preview] is off.
// Keyboard: Tab reaches the thumbnails, the arrows and Home / End go from one to the other.
@Component({
  selector: 'm-gallery',
  imports: [UiTranslatePipe, ImageViewerComponent],
  templateUrl: './gallery.component.html',
  styleUrls: ['../../shared/base.scss', './gallery.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "layout() === 'grid' ? 'grid' : 'single ' + thumbnails()",
  },
})
export class GalleryComponent {
  readonly images = input<GalleryImage[]>([]);
  readonly index = model(0);
  readonly layout = input<'single' | 'grid'>('single');
  // Side of the small images
  readonly thumbnails = input<'bottom' | 'top' | 'left' | 'right' | 'none'>('bottom');
  // A click opens the whole screen
  readonly preview = input(true, { transform: booleanAttribute });
  // Download button in the preview
  readonly downloadable = input(false, { transform: booleanAttribute });
  // "Gallery" by default
  readonly ariaLabel = input('image.gallery');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly opened = signal(false);
  // [images] can get shorter
  protected readonly place = computed(() =>
    Math.min(Math.max(0, this.index()), Math.max(0, this.images().length - 1)),
  );
  protected readonly current = computed((): GalleryImage | undefined => this.images()[this.place()]);

  protected openAt(index: number) {
    this.index.set(index);
    if (this.preview()) this.opened.set(true);
  }

  // Around the ends
  protected go(step: number) {
    const count = this.images().length;
    this.pick((this.place() + step + count) % count);
  }

  protected pick(index: number) {
    this.index.set(index);
    // Only the list: scrollIntoView would move the page too
    const thumbnail = this.thumbs()[index];
    const list = thumbnail?.parentElement;
    if (!list) return;
    const at = thumbnail.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    list.scrollBy({
      left: Math.min(0, at.left - box.left) + Math.max(0, at.right - box.right),
      top: Math.min(0, at.top - box.top) + Math.max(0, at.bottom - box.bottom),
    });
  }

  private thumbs(): HTMLElement[] {
    return [...this.host.nativeElement.querySelectorAll<HTMLElement>('.thumb')];
  }

  protected onKeydown(event: KeyboardEvent) {
    const thumbs = this.thumbs();
    const next = focusByArrow(event, thumbs);
    if (next) this.pick(thumbs.indexOf(next));
  }
}
