import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CartesianChart } from './cartesian-chart';
import { ChartAxesComponent } from './chart-axes.component';
import { ChartFrameComponent } from './chart-frame.component';
import { chartLinePath, type ChartPoint, type SeriesChartConfig } from './charts';

export interface LineChartConfig extends SeriesChartConfig {
  // Curves instead of straight lines. They never go past the values
  smooth?: boolean;
  // Fills the space under the lines
  area?: boolean;
  // A dot on every value. Without it, only on the ones under the pointer
  points?: boolean;
}

// How values change, over time most often. Everything is in one input:
// <m-line-chart [config]="{ labels: ['Jan', 'Feb'], series: [{ name: 'Sales', data: [12, 30] }] }" />
// The values of every line show when the pointer is over the chart, or with the arrows. A null
// value cuts the line. The axis starts at 0, unless [config] has a min.
@Component({
  selector: 'm-line-chart',
  imports: [ChartAxesComponent, ChartFrameComponent],
  template: `
    <m-chart-frame
      lines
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
          <g [mChartAxes]="axes()"></g>
          @if (cursor(); as cursor) {
            <line
              class="cursor"
              [attr.x1]="cursor.x"
              [attr.x2]="cursor.x"
              [attr.y1]="layout().top"
              [attr.y2]="layout().bottom"
            />
          }
          @for (line of lines(); track $index) {
            @if (line.area) {
              <path class="area" [attr.d]="line.area" [style.fill]="line.color" />
            }
          }
          @for (line of lines(); track $index) {
            <path class="line" [attr.d]="line.path" [style.stroke]="line.color" />
            @for (dot of line.dots; track $index) {
              <circle r="4" [attr.cx]="dot.x" [attr.cy]="dot.y" [style.fill]="line.color" />
            }
          }
          @for (dot of cursor()?.dots; track $index) {
            <circle r="5" [attr.cx]="dot.x" [attr.cy]="dot.y" [style.fill]="dot.color" />
          }
        </svg>
      }
    </m-chart-frame>
  `,
  styleUrls: ['../../shared/base.scss', './chart.scss'],
  styles: `
    :where(:host) {
      --m-chart-line-width: 2px;
      --m-chart-area-opacity: 0.1;
      /* Ring around the dots: the color behind the chart */
      --m-chart-gap-color: var(--m-surface-0);
    }

    .line {
      fill: none;
      stroke-width: var(--m-chart-line-width);
      stroke-linecap: round;
      stroke-linejoin: round;
    }

    .area {
      opacity: var(--m-chart-area-opacity);
    }

    .cursor {
      stroke: var(--m-chart-axis-color);
      stroke-width: 1px;
    }

    circle {
      stroke: var(--m-chart-gap-color);
      stroke-width: 2px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LineChartComponent extends CartesianChart<LineChartConfig> {
  readonly config = input.required<LineChartConfig>();

  protected override readonly onEdges = true;

  protected readonly lines = computed(() => {
    const { smooth, area, points } = this.config();
    const { label, value, base } = this.layout();
    return this.series().map(({ color, values }) => {
      // Cut where a value is missing
      const parts: ChartPoint[][] = [[]];
      values.forEach((amount, index) => {
        if (amount === null) parts.push([]);
        else parts[parts.length - 1].push({ x: label(index), y: value(amount) });
      });
      const drawn = parts.filter((part) => part.length);
      return {
        color,
        path: drawn.map((part) => chartLinePath(part, smooth)).join(''),
        area: area
          ? drawn
              .map(
                (part) =>
                  `${chartLinePath(part, smooth)}L${part[part.length - 1].x},${base}L${part[0].x},${base}Z`,
              )
              .join('')
          : '',
        // A value alone has no line to show it
        dots: drawn.filter((part) => points || part.length === 1).flat(),
      };
    });
  });

  protected readonly cursor = computed(() => {
    const index = this.active();
    if (index === null) return null;
    const { label, value } = this.layout();
    const x = label(index);
    return {
      x,
      dots: this.series().flatMap(({ color, values }) => {
        const amount = values[index];
        return amount === null ? [] : { x, y: value(amount), color };
      }),
    };
  });
}
