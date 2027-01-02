import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { BarChartComponent, type BarChartConfig } from './bar-chart.component';
import { chartLinePath, chartSlicePath, chartTicks } from './charts';
import { LineChartComponent, type LineChartConfig } from './line-chart.component';
import { PieChartComponent, type PieChartConfig } from './pie-chart.component';

const LABELS = ['Jan', 'Feb', 'Mar'];

@Component({
  imports: [BarChartComponent],
  template: `<div [style.width.px]="width()"><m-bar-chart [config]="config()" /></div>`,
})
class BarHost {
  readonly width = signal(500);
  readonly config = signal<BarChartConfig>({
    title: 'Sales',
    labels: LABELS,
    series: [
      { name: 'Shop', data: [10, 20, 30] },
      { name: 'Web', data: [5, null, -10] },
    ],
  });
}

@Component({
  imports: [LineChartComponent],
  template: `<m-line-chart style="width: 500px" [config]="config()" />`,
})
class LineHost {
  readonly config = signal<LineChartConfig>({
    title: 'Visits',
    labels: LABELS,
    series: [{ name: 'Visits', data: [10, 20, 30] }],
  });
}

@Component({
  imports: [PieChartComponent],
  template: `<m-pie-chart style="width: 500px" [config]="config()" />`,
})
class PieHost {
  readonly config = signal<PieChartConfig>({
    title: 'Orders',
    data: [
      { label: 'Paid', value: 75 },
      { label: 'Late', value: 25 },
    ],
  });
}

const number = (element: Element, name: string) => Number(element.getAttribute(name));
const bars = () => findAll('rect.bar') as unknown as SVGRectElement[];
const tooltip = () =>
  document.querySelector<HTMLElement>('.tooltip')?.innerText.split(/\s+/).join(' ');
const texts = (selector: string) => findAll(selector).map((item) => item.textContent.trim());
const measured = () => expect.poll(() => find('svg').getAttribute('viewBox')).toMatch(/^0 0 500 /);

describe('chart helpers', () => {
  it('makes round ticks around the values', () => {
    expect(chartTicks(0, 87, 5)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(chartTicks(-14, 30, 5)).toEqual([-20, -10, 0, 10, 20, 30]);
    expect(chartTicks(0, 0.3, 3)).toEqual([0, 0.1, 0.2, 0.3]);
    expect(chartTicks(0, 0, 5)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
  });

  it('draws smooth lines that stay between their points', () => {
    const points = [0, 100, 100, 0].map((y, index) => ({ x: index * 30, y }));
    const ys = [...chartLinePath(points, true).matchAll(/,(-?[\d.]+)/g)].map(([, y]) => Number(y));
    expect(Math.min(...ys)).toBe(0);
    expect(Math.max(...ys)).toBe(100);
  });

  it('draws a full turn', () => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', chartSlicePath(50, 40, 0, 0, 2 * Math.PI));
    expect(path.getTotalLength()).toBeCloseTo(2 * Math.PI * 40, 0);
  });
});

describe('rounded slices', () => {
  // Only the shapes of the page know what is inside them
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  beforeEach(() => document.body.append(svg));
  afterEach(() => {
    svg.replaceChildren();
    svg.remove();
  });

  const slice = (inner: number, to: number, corner: number) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', chartSlicePath(100, 90, inner, 0, to, corner));
    svg.append(path);
    return path;
  };
  const inside = (path: SVGPathElement, angle: number, length: number) =>
    path.isPointInFill(
      new DOMPoint(100 + length * Math.sin(angle), 100 - length * Math.cos(angle)),
    );

  it('cuts the corners, and nothing else', () => {
    for (const to of [1, 2, 4, 6]) {
      for (const length of [89, 51]) {
        expect(inside(slice(50, to, 0), 0.01, length)).toBe(true);
        expect(inside(slice(50, to, 12), 0.01, length)).toBe(false);
        expect(inside(slice(50, to, 12), to - 0.01, length)).toBe(false);
        expect(inside(slice(50, to, 12), to / 2, length)).toBe(true);
      }
      expect(inside(slice(50, to, 12), 0.01, 70)).toBe(true);
    }
    expect(inside(slice(0, 1, 12), 0.5, 3)).toBe(true);
    expect(inside(slice(0, 1, 12), 0.01, 89)).toBe(false);
  });

  it('fits in thin slices, whatever the radius', () => {
    for (const inner of [0, 50]) {
      for (const to of [0.01, 0.05, 1, 3.2, 6.2]) {
        const path = slice(inner, to, 500);
        expect(path.getAttribute('d')).not.toContain('NaN');
        expect(inside(path, to / 2, 70)).toBe(true);
      }
    }
  });
});

describe('BarChartComponent', () => {
  it('draws the bars from 0, in proportion', async () => {
    await render(BarHost);
    await measured();
    const [jan, feb, mar, web, negative] = [0, 2, 3, 1, 4].map((index) => bars()[index]);
    expect(bars().length).toBe(5);
    expect(number(feb, 'height') / number(jan, 'height')).toBeCloseTo(2, 1);
    expect(number(mar, 'height') / number(jan, 'height')).toBeCloseTo(3, 1);
    expect(number(web, 'x')).toBeGreaterThan(number(jan, 'x'));
    expect(number(negative, 'y')).toBeCloseTo(number(mar, 'y') + number(mar, 'height'), 1);
    expect(negative.classList).toContain('bottom');
  });

  it('stacks them, without a hole or an overlap', async () => {
    const { componentInstance: host } = await render(BarHost);
    host.config.update((config) => ({ ...config, stacked: true }));
    await expect.poll(() => number(bars()[0], 'x') === number(bars()[1], 'x')).toBe(true);
    const [shop, web] = bars();
    expect(number(web, 'y') + number(web, 'height')).toBeCloseTo(number(shop, 'y') - 2, 1);
    expect(shop.classList).not.toContain('top');
    expect(web.classList).toContain('top');
  });

  it('rounds the end of the bars with the radius of the config', async () => {
    const { componentInstance: host } = await render(BarHost);
    const shape = (index: number) => getComputedStyle(bars()[index]).clipPath;
    expect(shape(0)).not.toContain('10px');
    host.config.update((config) => ({ ...config, radius: 10 }));
    await expect.poll(() => shape(0)).toContain('round 10px 10px 0px 0px');
    // Under 0
    expect(shape(4)).toContain('round 0px 0px 10px 10px');
    host.config.update((config) => ({ ...config, stacked: true }));
    await expect.poll(() => shape(0)).toBe('none');
    expect(shape(1)).toContain('round 10px 10px 0px 0px');
  });

  it('goes from left to right', async () => {
    const { componentInstance: host } = await render(BarHost);
    host.config.update((config) => ({ ...config, horizontal: true, showValues: true }));
    await expect.poll(() => bars()[0].classList.contains('right')).toBe(true);
    expect(number(bars()[2], 'width') / number(bars()[0], 'width')).toBeCloseTo(2, 1);
    expect(texts('svg > text')).toContain('-10');
  });

  it('follows its width, and keeps its marks inside', async () => {
    const { componentInstance: host } = await render(BarHost);
    await measured();
    host.width.set(240);
    await expect.poll(() => find('svg').getAttribute('viewBox')).toBe('0 0 240 300');
    await expect
      .poll(() => Math.max(...bars().map((bar) => number(bar, 'x') + number(bar, 'width'))))
      .toBeLessThan(240);
  });

  it('does not cut the labels', async () => {
    const { componentInstance: host } = await render(BarHost);
    host.width.set(320);
    const format = { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 } as const;
    for (const horizontal of [false, true]) {
      host.config.set({
        labels: ['WWWWWWWWWWWWWW', 'Organic cotton hoodie', 'Mug'],
        series: [{ name: 'Sold', data: [-4800, 8800, 7100] }],
        showValues: true,
        horizontal,
        format,
      });
      await expect.poll(() => !!document.querySelector('rect.right')).toBe(horizontal);
      const box = find('svg').getBoundingClientRect();
      for (const text of findAll('svg text')) {
        const { left, right } = text.getBoundingClientRect();
        expect(left, text.textContent).toBeGreaterThanOrEqual(box.left - 0.5);
        expect(right, text.textContent).toBeLessThanOrEqual(box.right + 0.5);
      }
    }
  });

  it('shows the values of the label under the pointer', async () => {
    await render(BarHost);
    await measured();
    const svg = find('svg');
    const box = svg.getBoundingClientRect();
    const move = (x: number) =>
      svg.dispatchEvent(
        new PointerEvent('pointermove', { clientX: box.left + x, clientY: box.top + 50 }),
      );
    move(490);
    await expect.poll(tooltip).toBe('Mar 30 Shop -10 Web');
    move(60);
    await expect.poll(tooltip).toBe('Jan 10 Shop 5 Web');
    svg.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
    await expect.poll(tooltip).toBe(undefined);
  });

  it('is empty without values', async () => {
    const { componentInstance: host } = await render(BarHost);
    host.config.set({ labels: LABELS, series: [{ name: 'Shop', data: [null, NaN] }] });
    await expect.poll(() => document.querySelector('svg')).toBe(null);
    expect(find('.empty').textContent.trim()).toBe('No data');
  });

  it('has a table and no accessibility problem', async () => {
    const { componentInstance: host } = await render(BarHost);
    expect(texts('tbody tr:last-child > *')).toEqual(['Mar', '30', '-10']);
    expect(await accessibilityProblems()).toEqual([]);
    host.config.update((config) => ({ ...config, table: true }));
    await expect.poll(() => !!document.querySelector('.table')).toBe(true);
    expect(await accessibilityProblems()).toEqual([]);
  });
});

describe('LineChartComponent', () => {
  it('reads the values with the keyboard', async () => {
    await render(LineHost);
    await userEvent.keyboard('{Tab}');
    await expect.poll(tooltip).toBe('Jan 10 Visits');
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => find('[role=status]').textContent).toBe('Feb: Visits 20');
    await userEvent.keyboard('{End}{ArrowRight}');
    await expect.poll(tooltip).toBe('Mar 30 Visits');
    await userEvent.keyboard('{Escape}');
    await expect.poll(tooltip).toBe(undefined);
  });

  it('cuts the line where a value is missing, with a dot on a value alone', async () => {
    const { componentInstance: host } = await render(LineHost);
    host.config.set({
      labels: ['1', '2', '3', '4'],
      series: [{ name: 'Visits', data: [1, 2, null, 4] }],
    });
    await expect.poll(() => find('path.line').getAttribute('d')?.match(/M/g)?.length).toBe(2);
    expect(findAll('circle').length).toBe(1);
  });

  it('starts at 0, or at the min asked', async () => {
    const { componentInstance: host } = await render(LineHost);
    await expect.poll(() => texts('g text')[0]).toBe('0');
    host.config.update((config) => ({ ...config, min: 10, max: 30 }));
    await expect.poll(() => texts('g text')[0]).toBe('10');
  });

  it('shortens the large values of the axis', async () => {
    const { componentInstance: host } = await render(LineHost);
    host.config.set({ labels: LABELS, series: [{ name: 'Visits', data: [0, 15000, 20000] }] });
    await expect.poll(() => texts('g text')).toContain('20K');
    expect(texts('td')).toContain('20,000');
  });

  it('has no accessibility problem', async () => {
    await render(LineHost);
    expect(await accessibilityProblems()).toEqual([]);
  });
});

describe('PieChartComponent', () => {
  it('gives the share of each slice', async () => {
    await render(PieHost);
    expect(findAll('path').length).toBe(2);
    expect(texts('.legend strong')).toEqual(['75%', '25%']);
    expect(texts('tbody tr:first-child > *')).toEqual(['Paid', '75', '75%']);
  });

  it('shows the slice under the pointer', async () => {
    await render(PieHost);
    // Late: the last quarter, at the top left
    await userEvent.hover(find('svg'), { position: { x: 80, y: 80 } });
    await expect.poll(tooltip).toBe('Late 25 (25%)');
    expect(findAll('path.faded').length).toBe(1);
  });

  it('has a total in the middle of a donut', async () => {
    const { componentInstance: host } = await render(PieHost);
    host.config.update((config) => ({ ...config, donut: true, showTotal: true }));
    await expect.poll(() => texts('svg text')).toEqual(['100', 'Total']);
  });

  it('rounds its slices with the radius of the config', async () => {
    const { componentInstance: host } = await render(PieHost);
    const square = find('path').getAttribute('d');
    host.config.update((config) => ({ ...config, radius: 10 }));
    await expect.poll(() => find('path').getAttribute('d')).toContain('A10,10');
    expect(square).not.toContain('A10,10');
  });

  it('draws one slice alone, and is empty without values', async () => {
    const { componentInstance: host } = await render(PieHost);
    host.config.set({
      data: [
        { label: 'Paid', value: 5 },
        { label: 'Late', value: -3 },
      ],
    });
    await expect.poll(() => findAll('path.whole').length).toBe(1);
    expect(texts('.legend strong')).toEqual(['100%', '0%']);
    host.config.set({ data: [{ label: 'Paid', value: 0 }] });
    await expect.poll(() => document.querySelector('svg')).toBe(null);
  });

  it('has no accessibility problem', async () => {
    await render(PieHost);
    expect(await accessibilityProblems()).toEqual([]);
  });
});
