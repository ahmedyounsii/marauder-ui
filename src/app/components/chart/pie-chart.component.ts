import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ChartBase } from './chart-base';
import { ChartFrameComponent } from './chart-frame.component';
import { chartColor, type ChartConfig, chartSlicePath, chartTextWidth } from './charts';

export interface PieChartItem {
  // Text or translation key
  label: string;
  // Under 0, it counts as 0
  value: number;
  // Any CSS color. By default, the next one of --m-chart-color-1 to 8
  color?: string;
}

export interface PieChartConfig extends ChartConfig {
  data: readonly PieChartItem[];
  // A ring instead of a disc
  donut?: boolean;
  // Writes the total in the middle of the ring
  showTotal?: boolean;
  // Of the corners of the slices, in px. Smaller on the slices too thin for it
  radius?: number;
}

const HEIGHT = 240;
// Size of the hole of a donut
const HOLE = 0.64;

// Parts of a whole, in order from the top. Everything is in one input:
// <m-pie-chart [config]="{ data: [{ label: 'Paid', value: 62 }, { label: 'Late', value: 38 }] }" />
// The legend gives the percents, and each slice its value when the pointer is over it, or with
// the arrows. Over six slices or so, a bar chart is easier to read.
@Component({
  selector: 'm-pie-chart',
  imports: [ChartFrameComponent],
  template: `
    <m-chart-frame
      square
      [config]="config()"
      [name]="name()"
      [height]="height()"
      [empty]="empty()"
      [legend]="legend()"
      [table]="table()"
      [tooltip]="tooltip()"
      [status]="status()"
    >
      @if (!empty()) {
        <svg
          role="img"
          tabindex="0"
          [attr.aria-label]="name()"
          [attr.viewBox]="'0 0 ' + height() + ' ' + height()"
          (pointerleave)="onLeave($event)"
          (focus)="onFocus($event)"
          (blur)="pick(null)"
          (keydown)="onKeydown($event)"
        >
          @for (slice of slices(); track $index) {
            @if (slice.path) {
              <path
                [attr.d]="slice.path"
                [class.whole]="slice.share === 1"
                [class.faded]="active() !== null && active() !== $index"
                [style.fill]="slice.color"
                (pointerenter)="pick($index)"
                (pointerdown)="pick($index)"
              />
            }
          }
          @if (center(); as center) {
            <text
              class="total"
              text-anchor="middle"
              [attr.x]="height() / 2"
              [attr.y]="height() / 2 + 2"
              [style.font-size.px]="center.size"
            >
              {{ center.value }}
            </text>
            <text
              class="total-label"
              text-anchor="middle"
              [attr.x]="height() / 2"
              [attr.y]="height() / 2 + 20"
            >
              {{ center.label }}
            </text>
          }
        </svg>
      }
    </m-chart-frame>
  `,
  styleUrls: ['../../shared/base.scss', './chart.scss'],
  styles: `
    :where(:host) {
      /* Space between the slices: the color behind the chart */
      --m-chart-gap-color: var(--m-surface-0);
      /* The other slices, when one is picked */
      --m-chart-faded-opacity: 0.45;
    }

    path {
      stroke: var(--m-chart-gap-color);
      stroke-width: 2px;
      stroke-linejoin: round;
      transition: opacity 0.15s;
    }

    .whole {
      stroke: none;
    }

    .faded {
      opacity: var(--m-chart-faded-opacity);
    }

    text {
      pointer-events: none;
    }

    .total {
      fill: var(--m-chart-title-color);
      font-weight: 600;
    }

    .total-label {
      fill: var(--m-chart-text-color);
      font-size: 12px;
    }

    @media (prefers-reduced-motion: reduce) {
      path {
        transition: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PieChartComponent extends ChartBase<PieChartConfig> {
  readonly config = input.required<PieChartConfig>();

  protected readonly height = computed(() => this.config().height ?? HEIGHT);

  private readonly items = computed(() =>
    (this.config().data ?? []).map(({ label, value, color }, index) => ({
      name: this.text(label),
      amount: Number.isFinite(value) ? Math.max(0, value) : 0,
      color: chartColor(index, color),
    })),
  );
  private readonly total = computed(() =>
    this.items().reduce((total, { amount }) => total + amount, 0),
  );
  protected readonly count = computed(() => this.items().length);
  protected readonly empty = computed(() => !this.total());

  private readonly percent = computed(() => {
    const numbers = new Intl.NumberFormat(this.language.current(), {
      style: 'percent',
      maximumFractionDigits: 1,
    });
    return (share: number) => numbers.format(share);
  });

  protected readonly slices = computed(() => {
    const center = this.height() / 2;
    const radius = center - 2;
    const hole = this.config().donut ? radius * HOLE : 0;
    const corner = this.config().radius ?? 0;
    const total = this.total() || 1;
    let before = 0;
    return this.items().map(({ name, amount, color }) => {
      const share = amount / total;
      const from = (before / total) * 2 * Math.PI;
      before += amount;
      const to = (before / total) * 2 * Math.PI;
      const middle = (from + to) / 2;
      const distance = hole ? (radius + hole) / 2 : radius * 0.6;
      return {
        name,
        color,
        share,
        value: this.format()(amount),
        percent: this.percent()(share),
        path: share ? chartSlicePath(center, radius, hole, from, to, corner) : '',
        // Where its tooltip goes, in %
        x: 50 + (Math.sin(middle) * distance * 50) / center,
        y: 50 - (Math.cos(middle) * distance * 50) / center,
      };
    });
  });

  protected readonly legend = computed(() =>
    (this.config().legend ?? true)
      ? this.slices().map(({ name, color, percent }) => ({ name, color, value: percent }))
      : [],
  );
  protected readonly table = computed(() => ({
    columns: ['chart.category', 'chart.value', 'chart.share'].map((key) => this.text(key)),
    rows: this.slices().map(({ name, value, percent }) => [name, value, percent]),
  }));
  protected readonly tooltip = computed(() => {
    const index = this.active();
    if (index === null) return null;
    const { name, color, value, percent, x, y } = this.slices()[index];
    return { title: name, rows: [{ name: `(${percent})`, color, value }], x, y };
  });

  protected readonly center = computed(() => {
    const { donut, showTotal } = this.config();
    if (!donut || !showTotal) return null;
    const value = this.format()(this.total());
    // As large as the hole allows
    const room = this.height() * HOLE * 0.8;
    return {
      value,
      label: this.text('chart.total'),
      size: Math.min(28, (12 * room) / chartTextWidth(value)),
    };
  });
}
