import {
  afterNextRender,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  type Signal,
  signal,
} from '@angular/core';
import type { ChartAxes } from './chart-axes.component';
import { ChartBase } from './chart-base';
import {
  chartColor,
  chartEllipsis,
  chartTextWidth,
  chartTicks,
  type SeriesChartConfig,
} from './charts';

const HEIGHT = 300;
// Until the browser measures the chart, and on the server
const WIDTH = 600;
// Longest label under the chart, and longest one on its side (share of the width)
const LABEL_WIDTH = 110;
const SIDE_LABELS = 0.35;
// Line of text under the chart
const LABEL_HEIGHT = 26;
const LABEL_SPACE = 8;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// Chart with an axis for the labels and one for the values. Horizontal: the labels are on the side
export abstract class CartesianChart<C extends SeriesChartConfig> extends ChartBase<C> {
  protected readonly horizontal: Signal<boolean> = signal(false);
  // The first and last labels are on the edges of the chart, instead of in the middle of their band
  protected readonly onEdges: boolean = false;
  // Room kept for what is written past the end of the marks
  protected readonly valueSpace: Signal<{ before: number; after: number }> = signal({
    before: 0,
    after: 0,
  });

  protected readonly width = signal(WIDTH);
  protected readonly height = computed(() => this.config().height ?? HEIGHT);

  protected readonly labels = computed(() =>
    (this.config().labels ?? []).map((label) => this.text(label)),
  );
  protected readonly series = computed(() =>
    (this.config().series ?? []).map(({ name, data, color }, index) => ({
      name: this.text(name),
      color: chartColor(index, color),
      values: this.labels().map((_, label) => {
        const value = data[label];
        return Number.isFinite(value) ? (value as number) : null;
      }),
    })),
  );
  protected readonly count = computed(() => this.labels().length);
  protected readonly empty = computed(() =>
    this.series().every(({ values }) => values.every((value) => value === null)),
  );

  protected readonly legend = computed(() => {
    const series = this.series();
    return (this.config().legend ?? series.length > 1) ? series : [];
  });
  protected readonly table = computed(() => ({
    columns: [this.text('chart.category'), ...this.series().map(({ name }) => name)],
    rows: this.labels().map((label, index) => [
      label,
      ...this.series().map(({ values }) => {
        const value = values[index];
        return value === null ? '' : this.format()(value);
      }),
    ]),
  }));

  // Lowest and highest points to draw
  protected bounds(): [number, number] {
    let min = Infinity;
    let max = -Infinity;
    for (const { values } of this.series()) {
      for (const value of values) {
        if (value === null) continue;
        min = Math.min(min, value);
        max = Math.max(max, value);
      }
    }
    return [min, max];
  }

  // Where everything goes, in px
  protected readonly layout = computed(() => {
    const horizontal = this.horizontal();
    const width = this.width();
    const height = this.height();
    const labels = this.labels();
    const space = this.valueSpace();
    const [low, high] = this.bounds();
    const min = Math.min(low, this.config().min ?? 0);
    const max = Math.max(high, this.config().max ?? 0);

    const top = 10 + (horizontal ? 0 : space.after);
    const bottom = height - LABEL_HEIGHT - (horizontal ? 0 : space.before);
    const maxLabel = horizontal ? width * SIDE_LABELS : LABEL_WIDTH;
    const texts = labels.map((label) => chartEllipsis(label, maxLabel));
    const textWidth = texts.reduce((longest, text) => Math.max(longest, chartTextWidth(text)), 0);

    let left = textWidth + LABEL_SPACE + space.before;
    const ticks = horizontal
      ? chartTicks(min, max, clamp((width - left - space.after) / 90, 2, 10))
      : chartTicks(min, max, clamp((bottom - top) / 50, 2, 10));
    const format = this.tickFormat(ticks);
    const tickTexts = ticks.map(format);
    const tickWidth = Math.max(...tickTexts.map(chartTextWidth));
    let right = width - Math.max(12, tickWidth / 2) - space.after;
    if (!horizontal) {
      left = tickWidth + LABEL_SPACE;
      right = width - 4;
      if (this.onEdges) {
        left = Math.max(left, chartTextWidth(texts[0] ?? '') / 2);
        right = width - Math.max(8, chartTextWidth(texts.at(-1) ?? '') / 2);
      }
    }
    right = Math.max(right, left + 10);

    const first = ticks[0];
    const range = ticks[ticks.length - 1] - first;
    const value = (amount: number) =>
      horizontal
        ? left + ((amount - first) / range) * (right - left)
        : bottom - ((amount - first) / range) * (bottom - top);

    const start = horizontal ? top : left;
    const length = horizontal ? bottom - top : right - left;
    const gaps = this.onEdges ? labels.length - 1 : labels.length;
    const band = length / Math.max(1, gaps);
    const label = (index: number) => {
      if (!this.onEdges) return start + (index + 0.5) * band;
      return gaps ? start + index * band : start + length / 2;
    };

    return {
      horizontal,
      left,
      right,
      top,
      bottom,
      start,
      band,
      // Position of a value and of a label on their axis
      value,
      label,
      // Where the bars and the areas start
      base: value(clamp(0, first, first + range)),
      ticks: ticks.map((tick, index) => ({ at: value(tick), text: tickTexts[index] })),
      texts,
      // One label out of several when they don't all fit
      every: Math.max(1, Math.ceil((horizontal ? 16 : textWidth + 12) / band)),
    };
  });

  protected readonly axes = computed<ChartAxes>(() => {
    const { horizontal, left, right, top, bottom, label, base, ticks, texts, every } =
      this.layout();
    const space = this.valueSpace();
    const line = (at: number) =>
      horizontal
        ? { x1: at, x2: at, y1: top, y2: bottom }
        : { x1: left, x2: right, y1: at, y2: at };
    const under = this.height() - 6;
    const side = left - LABEL_SPACE;
    return {
      lines: ticks.map(({ at }) => line(at)),
      base: line(base),
      texts: [
        ...ticks.map(({ at, text }) =>
          horizontal
            ? { x: at, y: under, anchor: 'middle' as const, text }
            : { x: side, y: at + 4, anchor: 'end' as const, text },
        ),
        ...texts.flatMap((text, index) => {
          if (index % every) return [];
          const at = label(index);
          return horizontal
            ? { x: side - space.before, y: at + 4, anchor: 'end' as const, text }
            : { x: at, y: under, anchor: 'middle' as const, text };
        }),
      ],
    };
  });

  protected readonly tooltip = computed(() => {
    const index = this.active();
    if (index === null) return null;
    const rows = this.series().flatMap(({ name, color, values }) => {
      const value = values[index];
      return value === null ? [] : { name, color, value: this.format()(value) };
    });
    if (!rows.length) return null;
    const { horizontal, label, top, left, band } = this.layout();
    // Horizontal: under the bars, to leave them and their label visible
    const x = horizontal ? left : label(index);
    const y = horizontal ? label(index) + band / 2 : top;
    return {
      title: this.labels()[index],
      rows,
      x: (x / this.width()) * 100,
      y: (y / this.height()) * 100,
    };
  });

  constructor() {
    super();
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new ResizeObserver(([{ contentRect }]) => {
        // 0: in a closed tab
        if (contentRect.width) this.width.set(Math.round(contentRect.width));
      });
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  // The nearest label: no need to be right on a line or a bar
  protected onMove(event: PointerEvent) {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const { horizontal, start, band } = this.layout();
    const at = horizontal
      ? ((event.clientY - box.top) / box.height) * this.height()
      : ((event.clientX - box.left) / box.width) * this.width();
    const index = (at - start) / band;
    this.pick(clamp(this.onEdges ? Math.round(index) : Math.floor(index), 0, this.count() - 1));
  }

  // Shorter than the values: 20K from 10,000, and only the decimals that the ticks need
  private tickFormat(ticks: number[]): (value: number) => string {
    const format = this.config().format;
    if (typeof format === 'function') return format;
    const step = ticks[1] - ticks[0];
    const highest = Math.max(...ticks.map(Math.abs));
    const percent = format?.style === 'percent';
    const compact = !percent && highest >= 10000 && step * 100 >= highest;
    const decimals = Math.max(0, -Math.floor(Math.log10(step) + 1e-9) - (percent ? 2 : 0));
    const numbers = new Intl.NumberFormat(this.language.current(), {
      ...format,
      ...(compact && { notation: 'compact' }),
      minimumFractionDigits: 0,
      maximumFractionDigits: compact ? 2 : Math.min(20, decimals),
    });
    return (value) => numbers.format(value);
  }
}
