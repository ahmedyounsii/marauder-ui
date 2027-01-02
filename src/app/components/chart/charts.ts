// What the charts share: their config, the scale of an axis, and the shapes of their svg

// How the values are written: options of Intl.NumberFormat, in the current language, or your own
// function, e.g. { style: 'currency', currency: 'EUR' } or (value) => value + ' kg'
export type ChartFormat = Intl.NumberFormatOptions | ((value: number) => string);

export interface ChartConfig {
  // Above the chart. Text or translation key
  title?: string;
  // Names the chart for screen readers, when it has no title
  ariaLabel?: string;
  // Of the drawing, in px, without the title and the legend
  height?: number;
  format?: ChartFormat;
  // Under the chart. By default: always for a pie, from two series for the others
  legend?: boolean;
  // Shows the values in a table under the chart. Without it, only screen readers have the table
  table?: boolean;
  // Instead of the chart when there is nothing to show. Text or translation key
  emptyText?: string;
}

export interface ChartSeries {
  // Text or translation key
  name: string;
  // One value by label. null leaves a hole
  data: readonly (number | null | undefined)[];
  // Any CSS color. By default, the next one of --m-chart-color-1 to 8
  color?: string;
}

// Config of the charts with two axes
export interface SeriesChartConfig extends ChartConfig {
  // Along the axis: texts or translation keys
  labels: readonly (string | number)[];
  series: readonly ChartSeries[];
  // Ends of the axis of the values. It goes further when a value does
  min?: number;
  max?: number;
}

export interface ChartLegendItem {
  name: string;
  color: string;
  value?: string;
}

export interface ChartTooltip {
  title: string;
  rows: { name: string; value: string; color: string }[];
  // In % of the drawing
  x: number;
  y: number;
}

export interface ChartTable {
  columns: string[];
  rows: string[][];
}

export interface ChartPoint {
  x: number;
  y: number;
}

const COLORS = 8;

// The colors are never used twice: past the last one, grey
export const chartColor = (index: number, color?: string) =>
  color || (index < COLORS ? `var(--m-chart-color-${index + 1})` : 'var(--m-surface-400)');

// Round values for an axis that holds min and max, about `count` of them: 0, 20, 40...
export function chartTicks(min: number, max: number, count: number): number[] {
  if (max <= min) max = min + 1;
  const raw = (max - min) / Math.max(1, count);
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = power * ([1, 2, 5].find((factor) => factor * power >= raw * 0.999) ?? 10);
  const decimals = Math.min(100, Math.max(0, -Math.floor(Math.log10(step) + 1e-9)));
  // 0.3 / 0.1 is 2.9999999999999996
  const first = Math.floor(min / step + 1e-9);
  const last = Math.ceil(max / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, index) =>
    Number(((first + index) * step).toFixed(decimals)),
  );
}

// The server can't measure a text: about its width, in px, for a font size of 12px. On the large side,
// for the wide fonts: too much room is better than a cut label
const charWidth = (char: string) => {
  if (char > '\u2e80') return 12;
  if (/[\s.,:;'’|!ijl]/.test(char)) return 4;
  if (char === 'W') return 14;
  if (/[Mmw%@]/.test(char)) return 12;
  return /[\dA-Z€$£+−-]/.test(char) ? 8.8 : 7.6;
};
export const chartTextWidth = (text: string) =>
  [...text].reduce((width, char) => width + charWidth(char), 0);

export function chartEllipsis(text: string, width: number): string {
  if (chartTextWidth(text) <= width) return text;
  const chars = [...text];
  while (chars.length > 1 && chartTextWidth(chars.join('')) + 8 > width) chars.pop();
  return `${chars.join('').trimEnd()}…`;
}

const round = (value: number) => Number(value.toFixed(2));

// Line through the points. Smooth, it never goes past them: no dip under 0 that isn't in the data
export function chartLinePath(points: readonly ChartPoint[], smooth = false): string {
  if (!points.length) return '';
  const start = `M${round(points[0].x)},${round(points[0].y)}`;
  if (!smooth || points.length < 3) {
    return (
      start +
      points
        .slice(1)
        .map(({ x, y }) => `L${round(x)},${round(y)}`)
        .join('')
    );
  }
  const slopes = points
    .slice(1)
    .map(({ x, y }, index) => (y - points[index].y) / (x - points[index].x));
  const tangents = points.map((_, index) => {
    const before = slopes[index - 1] ?? slopes[index];
    const after = slopes[index] ?? before;
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });
  return (
    start +
    points
      .slice(1)
      .map(({ x, y }, index) => {
        const from = points[index];
        const third = (x - from.x) / 3;
        const curve = [
          [from.x + third, from.y + tangents[index] * third],
          [x - third, y - tangents[index + 1] * third],
          [x, y],
        ];
        return `C${curve.map((point) => point.map(round).join(',')).join(' ')}`;
      })
      .join('')
  );
}

// Slice of a pie around (center, center), from an angle to another, in radians from the top.
// With an inner radius, a part of a ring. corner: radius of its corners, as large as they fit
export function chartSlicePath(
  center: number,
  radius: number,
  inner: number,
  from: number,
  to: number,
  corner = 0,
): string {
  const at = (angle: number, length: number) =>
    `${round(center + length * Math.sin(angle))},${round(center - length * Math.cos(angle))}`;
  const arc = (length: number, large: boolean, sweep: number, end: string) =>
    `A${round(length)},${round(length)} 0 ${large ? 1 : 0} ${sweep} ${end}`;

  // An arc can't make a full turn: it is made of two. There is no corner
  if (to - from > 2 * Math.PI - 1e-4) {
    const circle = (length: number, sweep: number) =>
      `M${at(from, length)}${arc(length, false, sweep, at(from + Math.PI, length))}${arc(length, false, sweep, at(from, length))}Z`;
    return circle(radius, 1) + (inner ? circle(inner, 0) : '');
  }

  // The circle of a corner touches the arc and the side. Both corners of a thin slice share its arc
  const half = Math.sin(Math.min(to - from, Math.PI) / 2);
  const outside = Math.max(0, Math.min(corner, (radius - inner) / 2, (radius * half) / (1 + half)));
  const outsideAngle = Math.asin(outside / (radius - outside));
  const outsideEnd = (radius - outside) * Math.cos(outsideAngle);
  const start = `M${at(from, outsideEnd)}`;
  const top =
    (outside ? arc(outside, false, 1, at(from + outsideAngle, radius)) : '') +
    arc(radius, to - from - 2 * outsideAngle > Math.PI, 1, at(to - outsideAngle, radius)) +
    (outside ? arc(outside, false, 1, at(to, outsideEnd)) : '');
  // The slices of a disc keep their point in the middle
  if (!inner) return `${start}${top}L${round(center)},${round(center)}Z`;

  const inside = half < 1 ? Math.min(outside, (inner * half) / (1 - half)) : outside;
  const insideAngle = Math.asin(inside / (inner + inside));
  const insideEnd = (inner + inside) * Math.cos(insideAngle);
  return (
    `${start}${top}L${at(to, insideEnd)}` +
    (inside ? arc(inside, false, 1, at(to - insideAngle, inner)) : '') +
    arc(inner, to - from - 2 * insideAngle > Math.PI, 0, at(from + insideAngle, inner)) +
    (inside ? arc(inside, false, 1, at(from, insideEnd)) : '') +
    'Z'
  );
}
