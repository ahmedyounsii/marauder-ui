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

export type MeterGroupSize = 'sm' | 'md' | 'lg';

export interface MeterGroupItem {
  label: string;
  value: number;
  // Any CSS color, e.g. 'var(--m-red-500)'. One of METER_GROUP_COLORS by default
  color?: string;
  // Icon classes, e.g. "mi mi-star": shown in the legend instead of the dot, in the same color
  icon?: string;
}

// Colors of the items without one, in this order
export const METER_GROUP_COLORS = [
  'var(--m-violet-500)',
  'var(--m-emerald-500)',
  'var(--m-amber-500)',
  'var(--m-blue-500)',
  'var(--m-surface-500)',
  'var(--m-cyan-500)',
  'var(--m-pink-500)',
];

// Parts of a whole on a single bar, e.g. what fills a disk: each item takes its share of [max]
// (100 by default), and the rest stays empty. The legend under the bar gives the percents; with
// [showLegend]="false" it is only read by screen readers. [label] names the group for them, and
// is shown above the bar with [showLabel].
@Component({
  selector: 'm-meter-group',
  template: `
    @if (showLabel() && label()) {
      <div class="label" aria-hidden="true">{{ label() }}</div>
    }
    <div class="track" aria-hidden="true">
      @for (meter of meters(); track $index) {
        <div class="meter" [style.width.%]="meter.percent" [style.background]="meter.color"></div>
      }
    </div>
    <ul
      role="list"
      [class]="showLegend() ? 'legend' : 'visually-hidden'"
      [attr.aria-label]="label() || null"
    >
      @for (meter of meters(); track $index) {
        <li>
          @if (meter.icon) {
            <i [class]="meter.icon" aria-hidden="true" [style.color]="meter.color"></i>
          } @else {
            <span class="dot" aria-hidden="true" [style.background]="meter.color"></span>
          }
          <span class="text">{{ meter.label }} ({{ meter.text }})</span>
        </li>
      }
    </ul>
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-meter-group overrides them */
    :where(:host) {
      --m-meter-group-height: 6px;
      --m-meter-group-radius: var(--m-card-radius);
      --m-meter-group-background: var(--m-surface-200);
      --m-meter-group-gap: var(--m-spacing-sm);
      --m-meter-group-font-size: var(--m-font-size-sm);
      --m-meter-group-label-color: var(--m-surface-700);
      --m-meter-group-legend-color: var(--m-surface-700);
      --m-meter-group-legend-font-size: var(--m-font-size-xs);
      --m-meter-group-legend-gap: var(--m-spacing-xs) var(--m-spacing-md);
      --m-meter-group-dot-size: 6px;
      --m-meter-group-icon-size: var(--m-font-size-sm);
    }

    :where(:host(.sm)) {
      --m-meter-group-height: 4px;
    }
    :where(:host(.lg)) {
      --m-meter-group-height: 12px;
    }

    :host {
      display: block;
      /* The hidden legend stays inside */
      position: relative;
      font-size: var(--m-meter-group-font-size);
    }

    .label {
      margin-bottom: var(--m-meter-group-gap);
      color: var(--m-meter-group-label-color);
      font-weight: 500;
    }

    .track {
      display: flex;
      height: var(--m-meter-group-height);
      overflow: hidden;
      border-radius: var(--m-meter-group-radius);
      background: var(--m-meter-group-background);
    }

    /* Above max in total, the items shrink to fit in the bar */
    .meter {
      min-width: 0;
      transition: width 0.3s ease;
    }

    .meter:last-child {
      border-start-end-radius: var(--m-meter-group-radius);
      border-end-end-radius: var(--m-meter-group-radius);
    }

    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: var(--m-meter-group-legend-gap);
      margin-top: var(--m-meter-group-gap);
      color: var(--m-meter-group-legend-color);
      list-style: none;
    }

    li {
      display: flex;
      align-items: center;
      gap: 6px;
      font-variant-numeric: tabular-nums;
    }

    .dot {
      flex: none;
      width: var(--m-meter-group-dot-size);
      height: var(--m-meter-group-dot-size);
      border-radius: 50%;
    }

    i {
      flex: none;
      font-size: var(--m-meter-group-icon-size);
    }

    .text {
      font-size: var(--m-meter-group-legend-font-size);
    }

    @media (prefers-reduced-motion: reduce) {
      .meter {
        transition: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'size()' },
})
export class MeterGroupComponent {
  readonly items = input.required<MeterGroupItem[]>();
  // Value of the full bar
  readonly max = input(100, { transform: numberAttribute });
  // "Disk usage"
  readonly label = input('');
  readonly showLabel = input(false, { transform: booleanAttribute });
  readonly showLegend = input(true, { transform: booleanAttribute });
  readonly size = input<MeterGroupSize>('md');

  private readonly language = inject(LanguageService);

  protected readonly meters = computed(() => {
    const max = this.max();
    // "14%" in English, "14 %" in French
    const format = new Intl.NumberFormat(this.language.current(), {
      style: 'percent',
      maximumFractionDigits: 0,
    });
    return this.items().map(({ label, value, color, icon }, i) => {
      const share = max > 0 ? Math.max(0, value || 0) / max : 0;
      return {
        label,
        icon,
        color: color || METER_GROUP_COLORS[i % METER_GROUP_COLORS.length],
        percent: share * 100,
        text: format.format(share),
      };
    });
  });
}
