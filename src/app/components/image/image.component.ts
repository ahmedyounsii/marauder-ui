import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ImageViewerComponent } from './image-viewer.component';

// Image that opens on the whole screen with [preview], to zoom and turn it. When it can't be loaded, an
// icon takes its place, or [fallback].
@Component({
  selector: 'm-image',
  imports: [UiTranslatePipe, ImageViewerComponent],
  template: `
    @if (failed() && !fallback()) {
      <span
        class="missing"
        role="img"
        [attr.aria-label]="alt()"
        [style.width]="width() || null"
        [style.height]="height() || null"
      >
        <i class="mi mi-image-remove" aria-hidden="true"></i>
      </span>
    } @else {
      <img
        [src]="failed() ? fallback() : src()"
        [alt]="alt()"
        [attr.loading]="lazy() ? 'lazy' : null"
        [style.width]="width() || null"
        [style.height]="height() || null"
        (error)="failed.set(true)"
      />
      @if (preview() && !failed()) {
        <button
          type="button"
          class="open"
          aria-haspopup="dialog"
          [attr.aria-label]="('image.open' | mTranslate) + (alt() ? ': ' + alt() : '')"
          (click)="opened.set(true)"
        >
          <i class="mi mi-eye" aria-hidden="true"></i>
        </button>
      }
    }
    @if (preview()) {
      <m-image-viewer [(open)]="opened" [images]="images()" [downloadable]="downloadable()" />
    }
  `,
  styleUrls: ['../../shared/base.scss', './image.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageComponent {
  readonly src = input.required<string>();
  // What it shows. Empty for a decoration
  readonly alt = input.required<string>();
  // CSS sizes, e.g. '240px'
  readonly width = input('');
  readonly height = input('');
  // A click opens it on the whole screen
  readonly preview = input(false, { transform: booleanAttribute });
  // Larger image for the preview, the same one by default
  readonly previewSrc = input('');
  readonly caption = input('');
  // Download button in the preview
  readonly downloadable = input(false, { transform: booleanAttribute });
  // Shown when the image can't be loaded
  readonly fallback = input('');
  // Loaded when it comes near the screen
  readonly lazy = input(true, { transform: booleanAttribute });

  protected readonly opened = signal(false);
  // Another image gets another chance
  protected readonly failed = linkedSignal({ source: this.src, computation: () => false });
  protected readonly images = computed(() => [
    { src: this.previewSrc() || this.src(), alt: this.alt(), caption: this.caption() },
  ]);
}
