import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CartesianChart } from './cartesian-chart';
import { ChartAxesComponent } from './chart-axes.component';
import { ChartFrameComponent } from './chart-frame.component';
import { chartTextWidth, type SeriesChartConfig } from './charts';

export interface BarChartConfig extends SeriesChartConfig {
  // The series are on top of each other, instead of side by side
  stacked?: boolean;
  // Bars from left to right: for long labels
  horizontal?: boolean;
  // Writes the values at the end of the bars, where they fit. Stacked: the totals
  showValues?: boolean;
  // Largest thickness of a bar, in px
  barSize?: number;
  // Of the corners at the end of the bars, in px. By default, --m-chart-bar-radius
  radius?: number;
}

const BAR_SIZE = 24;
// Share of its band that a group of bars can take
const FILL = 0.8;
const GAP = 2;

interface Bar {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  // Side with the rounded corners: the end of the bar
  end: 'top' | 'bottom' | 'left' | 'right' | '';
}

// Compares amounts, in groups or stacked. Everything is in one input:
// <m-bar-chart [config]="{ labels: ['Jan', 'Feb'], series: [{ name: 'Sales', data: [12, 30] }] }" />
// The values show when the pointer is over a group, or with the arrows.
@Component({
  selector: 'm-bar-chart',
  imports: [ChartAxesComponent, ChartFrameComponent],
  template: `
    <m-chart-frame
      [style.--m-chart-bar-radius]="radius()"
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
          [attr.viewBox]="'0 0 ' + width() + ' ' + height()"
          [attr.height]="height()"
          (pointermove)="onMove($event)"
          (pointerdown)="onMove($event)"
          (pointerleave)="onLeave($event)"
          (focus)="onFocus($event)"
          (blur)="pick(null)"
          (keydown)="onKeydown($event)"
        >
          @if (hover(); as band) {
            <rect
              class="hover"
              [attr.x]="band.x"
              [attr.y]="band.y"
              [attr.width]="band.width"
              [attr.height]="band.height"
            />
          }
          <g [mChartAxes]="axes()"></g>
          @for (bar of drawing().bars; track $index) {
            <rect
              [class]="'bar ' + bar.end"
              [attr.x]="bar.x"
              [attr.y]="bar.y"
              [attr.width]="bar.width"
              [attr.height]="bar.height"
              [style.fill]="bar.color"
            />
          }
          @for (value of drawing().values; track $index) {
            <text [attr.x]="value.x" [attr.y]="value.y" [attr.text-anchor]="value.anchor">
              {{ value.text }}
            </text>
          }
        </svg>
      }
    </m-chart-frame>
  `,
  styleUrls: ['../../shared/base.scss', './chart.scss'],
  styles: `
    :where(:host) {
      /* Corners of the end of the bars */
      --m-chart-bar-radius: var(--m-input-radius);
      /* Behind the group of bars under the pointer */
      --m-chart-hover-background: var(--m-surface-100);
    }

    .hover {
      fill: var(--m-chart-hover-background);
    }

    .top {
      clip-path: inset(0 round var(--m-chart-bar-radius) var(--m-chart-bar-radius) 0 0);
    }

    .right {
      clip-path: inset(0 round 0 var(--m-chart-bar-radius) var(--m-chart-bar-radius) 0);
    }

    .bottom {
      clip-path: inset(0 round 0 0 var(--m-chart-bar-radius) var(--m-chart-bar-radius));
    }

    .left {
      clip-path: inset(0 round var(--m-chart-bar-radius) 0 0 var(--m-chart-bar-radius));
    }

    text {
      fill: var(--m-chart-title-color);
      font-size: 12px;
      font-weight: 600;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarChartComponent extends CartesianChart<BarChartConfig> {
  readonly config = input.required<BarChartConfig>();

  protected override readonly horizontal = computed(() => !!this.config().horizontal);

  // Also for the squares of the legend
  protected readonly radius = computed(() => {
    const radius = this.config().radius;
    return radius === undefined ? null : `${Math.max(0, radius)}px`;
  });

  // Sums of the values over and under 0, by label
  private readonly stacks = computed(() =>
    this.labels().map((_, index) => {
      let over = 0;
      let under = 0;
      for (const { values } of this.series()) {
        const value = values[index] ?? 0;
        if (value > 0) over += value;
        else under += value;
      }
      return { over, under };
    }),
  );

  protected override readonly valueSpace = computed(() => {
    if (!this.config().showValues) return { before: 0, after: 0 };
    const [min, max] = this.bounds();
    const size = (used: boolean) => {
      if (!used) return 0;
      if (!this.horizontal()) return 16;
      const amounts = this.config().stacked
        ? this.stacks().map(({ over, under }) => over + under)
        : this.series().flatMap(({ values }) => values.map((value) => value ?? 0));
      return 8 + Math.max(...amounts.map((amount) => chartTextWidth(this.format()(amount))));
    };
    return { before: size(min < 0), after: size(max > 0) };
  });

  // The bars start from 0, or their lengths would lie
  protected override bounds(): [number, number] {
    const [min, max] = this.config().stacked
      ? [
          Math.min(...this.stacks().map(({ under }) => under)),
          Math.max(...this.stacks().map(({ over }) => over)),
        ]
      : super.bounds();
    return [Math.min(0, min), Math.max(0, max)];
  }

  protected readonly hover = computed(() => {
    const index = this.active();
    if (index === null) return null;
    const { horizontal, left, right, top, bottom, start, band } = this.layout();
    const from = start + index * band;
    return horizontal
      ? { x: left, y: from, width: right - left, height: band }
      : { x: from, y: top, width: band, height: bottom - top };
  });

  protected readonly drawing = computed(() => {
    const { stacked, showValues, barSize = BAR_SIZE } = this.config();
    const { horizontal, band, label, value } = this.layout();
    const series = this.series();
    const columns = stacked ? 1 : series.length;
    const size = Math.min(barSize, Math.max(1, (band * FILL - (columns - 1) * GAP) / columns));
    const bars: Bar[] = [];
    const values: { x: number; y: number; anchor: string; text: string }[] = [];

    // From an amount to another, across the axis of the labels
    const add = (
      at: number,
      from: number,
      to: number,
      color: string,
      first: boolean,
      last: boolean,
    ) => {
      // Space with the previous bar of the stack
      const gap = first ? 0 : GAP;
      const length = Math.max(1, Math.abs(value(to) - value(from)) - gap);
      const forward = to > from;
      const side = horizontal ? (forward ? 'right' : 'left') : forward ? 'top' : 'bottom';
      const tip = value(to);
      const along = forward === horizontal ? tip - length : tip;
      bars.push({
        x: horizontal ? along : at,
        y: horizontal ? at : along,
        width: horizontal ? length : size,
        height: horizontal ? size : length,
        color,
        end: last ? side : '',
      });
    };
    // amount: what is written, at: where its bar ends
    const write = (center: number, amount: number, at: number, room: number) => {
      const text = this.format()(amount);
      if (!showValues || (horizontal ? 12 : chartTextWidth(text)) > room) return;
      const tip = value(at);
      values.push(
        horizontal
          ? { x: tip + (at < 0 ? -6 : 6), y: center + 4, anchor: at < 0 ? 'end' : 'start', text }
          : { x: center, y: tip + (at < 0 ? 15 : -6), anchor: 'middle', text },
      );
    };

    this.labels().forEach((_, index) => {
      const center = label(index);
      if (stacked) {
        const { over, under } = this.stacks()[index];
        const lastOf = (sign: number) =>
          series.reduce(
            (found, { values }, position) => ((values[index] ?? 0) * sign > 0 ? position : found),
            -1,
          );
        const last = { over: lastOf(1), under: lastOf(-1) };
        let up = 0;
        let down = 0;
        series.forEach(({ values, color }, position) => {
          const amount = values[index];
          if (!amount) return;
          const from = amount > 0 ? up : down;
          const end = amount > 0 ? last.over : last.under;
          add(center - size / 2, from, from + amount, color, !from, position === end);
          if (amount > 0) up += amount;
          else down += amount;
        });
        if (series.some(({ values }) => values[index] !== null))
          write(center, over + under, over || under, horizontal ? size : band);
        return;
      }
      const start = center - (columns * size + (columns - 1) * GAP) / 2;
      series.forEach(({ values, color }, position) => {
        const amount = values[index];
        if (amount === null) return;
        const at = start + position * (size + GAP);
        if (amount) add(at, 0, amount, color, true, true);
        const room = horizontal ? size : columns > 1 ? size + GAP : band;
        write(at + size / 2, amount, amount, room);
      });
    });
    return { bars, values };
  });
}
