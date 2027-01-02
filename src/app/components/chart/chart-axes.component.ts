import { ChangeDetectionStrategy, Component, input } from '@angular/core';

interface ChartAxisLine {
  x1: number;
  x2: number;
  y1: number;
  y2: number;
}

export interface ChartAxes {
  lines: ChartAxisLine[];
  // Where the values start
  base: ChartAxisLine;
  texts: { x: number; y: number; anchor: 'middle' | 'end'; text: string }[];
}

// Grid and labels of a chart, in its svg. Not used by itself
@Component({
  selector: 'g[mChartAxes]',
  template: `
    @for (line of axes().lines; track $index) {
      <svg:line
        class="grid"
        [attr.x1]="line.x1"
        [attr.x2]="line.x2"
        [attr.y1]="line.y1"
        [attr.y2]="line.y2"
      />
    }
    <svg:line
      class="base"
      [attr.x1]="axes().base.x1"
      [attr.x2]="axes().base.x2"
      [attr.y1]="axes().base.y1"
      [attr.y2]="axes().base.y2"
    />
    @for (text of axes().texts; track $index) {
      <svg:text [attr.x]="text.x" [attr.y]="text.y" [attr.text-anchor]="text.anchor">
        {{ text.text }}
      </svg:text>
    }
  `,
  styles: `
    line {
      stroke-width: 1px;
      shape-rendering: crispEdges;
    }

    .grid {
      stroke: var(--m-chart-grid-color);
    }

    .base {
      stroke: var(--m-chart-axis-color);
    }

    text {
      fill: var(--m-chart-text-color);
      font-size: 12px;
      font-variant-numeric: tabular-nums;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartAxesComponent {
  readonly axes = input.required<ChartAxes>({ alias: 'mChartAxes' });
}
