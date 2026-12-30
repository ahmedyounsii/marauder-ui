import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// Loading placeholder with a shimmer: the host itself is the box.
// Sized by width / height (or size for both), round with shape="circle".
@Component({
    selector: 'm-skeleton',
    template: '',
    styleUrls: ['../../shared/base.scss', './skeleton.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
      '[class.circle]': "shape() === 'circle'",
      '[style.width]': 'size() || width()',
      '[style.height]': 'size() || height()',
      '[style.border-radius]': 'borderRadius()',
      '[attr.role]': "ariaLabel() ? 'status' : null",
      '[attr.aria-label]': 'ariaLabel() || null',
      '[attr.aria-hidden]': 'ariaLabel() ? null : true',
    }
})
export class SkeletonComponent {
  readonly width = input('100%');
  readonly height = input('1rem');
  // Width and height at once (squares, circles)
  readonly size = input<string>();
  readonly shape = input<'rectangle' | 'circle'>('rectangle');
  readonly borderRadius = input<string>();
  // Announced to screen readers; without it the placeholder is hidden from them
  readonly ariaLabel = input('');
}
