import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

export type ProgressBarSeverity = 'primary' | 'success' | 'info' | 'warn' | 'danger';
export type ProgressBarSize = 'sm' | 'md' | 'lg';

// Progress of a task: [value] between [min] and [max] (0 to 100 by default), or [indeterminate]
// while the end is unknown. [showValue] writes the percent; [label] names it for screen readers
// and is shown above the bar with [showLabel].
@Component({
  selector: 'm-progress-bar',
  imports: [UiTranslatePipe],
  template: `
    @if (showLabel() || (showValue() && !indeterminate())) {
      <div class="top" aria-hidden="true">
        @if (showLabel()) {
          <span class="label">{{ label() || ('progress.label' | mTranslate) }}</span>
        }
        @if (showValue() && !indeterminate()) {
          <span class="value">{{ valueText() }}</span>
        }
      </div>
    }
    <div
      class="track"
      role="progressbar"
      [attr.aria-label]="label() || ('progress.label' | mTranslate)"
      [attr.aria-valuemin]="indeterminate() ? null : min()"
      [attr.aria-valuemax]="indeterminate() ? null : max()"
      [attr.aria-valuenow]="indeterminate() ? null : clamped()"
      [attr.aria-valuetext]="indeterminate() ? null : valueText()"
      [attr.aria-busy]="indeterminate() || null"
    >
      <div class="fill" [style.width.%]="indeterminate() ? null : percent()"></div>
    </div>
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-progress-bar overrides them */
    :where(:host) {
      --m-progress-bar-height: 8px;
      --m-progress-bar-radius: var(--m-card-radius);
      --m-progress-bar-background: var(--m-surface-200);
      --m-progress-bar-color: var(--m-primary-color);
      --m-progress-bar-gap: 6px;
      --m-progress-bar-font-size: 13px;
      --m-progress-bar-label-color: var(--m-surface-700);
      --m-progress-bar-value-color: var(--m-surface-600);
    }

    :where(:host(.sm)) {
      --m-progress-bar-height: 4px;
    }
    :where(:host(.lg)) {
      --m-progress-bar-height: 12px;
    }
    :where(:host(.success)) {
      --m-progress-bar-color: var(--m-success-color);
    }
    :where(:host(.info)) {
      --m-progress-bar-color: var(--m-info-color);
    }
    :where(:host(.warn)) {
      --m-progress-bar-color: var(--m-amber-500);
    }
    :where(:host(.danger)) {
      --m-progress-bar-color: var(--m-danger-color);
    }

    :host {
      display: block;
      font-size: var(--m-progress-bar-font-size);
    }

    .top {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: var(--m-progress-bar-gap);
    }

    .label {
      color: var(--m-progress-bar-label-color);
      font-weight: 500;
    }

    .value {
      margin-inline-start: auto;
      color: var(--m-progress-bar-value-color);
      font-variant-numeric: tabular-nums;
    }

    .track {
      position: relative;
      height: var(--m-progress-bar-height);
      overflow: hidden;
      border-radius: var(--m-progress-bar-radius);
      background: var(--m-progress-bar-background);
    }

    .fill {
      height: 100%;
      border-radius: inherit;
      background: var(--m-progress-bar-color);
      transition: width 0.3s ease;
    }

    :host(.indeterminate) .fill {
      position: absolute;
      inset-block: 0;
      width: 40%;
      animation: m-progress-slide 1.4s ease-in-out infinite;
    }

    @keyframes m-progress-slide {
      from {
        inset-inline-start: -40%;
      }
      to {
        inset-inline-start: 100%;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      :host(.indeterminate) .fill {
        inset-inline-start: 0;
        width: 100%;
        animation: none;
        opacity: 0.5;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'severity() + " " + size()',
    '[class.indeterminate]': 'indeterminate()',
  },
})
export class ProgressBarComponent {
  readonly value = input(0, { transform: numberAttribute });
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly showValue = input(false, { transform: booleanAttribute });
  // "Upload of photo.jpg". "Progress" in the current language by default
  readonly label = input('');
  readonly showLabel = input(false, { transform: booleanAttribute });
  readonly severity = input<ProgressBarSeverity>('primary');
  readonly size = input<ProgressBarSize>('md');

  protected readonly clamped = computed(() =>
    Math.min(this.max(), Math.max(this.min(), this.value() || 0)),
  );
  protected readonly percent = computed(() => {
    const range = this.max() - this.min();
    return range > 0 ? ((this.clamped() - this.min()) / range) * 100 : 0;
  });
  private readonly language = inject(LanguageService);
  // "45%" in English, "45 %" in French
  protected readonly valueText = computed(() =>
    new Intl.NumberFormat(this.language.current(), {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(this.percent() / 100),
  );
}
