import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

// Full-screen mask with a spinner, covering the app while it loads
@Component({
  selector: 'm-loader-mask',
  imports: [TranslatePipe],
  templateUrl: './loader-mask.component.html',
  styleUrl: './loader-mask.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    'aria-live': 'polite',
    '[class.opaque]': 'opaque()',
  },
})
export class LoaderMaskComponent {
  // Shown under the spinner
  readonly text = input<string>();
  // Hides the page underneath completely
  readonly opaque = input(false);
}
