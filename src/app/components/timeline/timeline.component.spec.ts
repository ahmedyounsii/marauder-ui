import { Component, signal } from '@angular/core';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import {
  TimelineComponent,
  type TimelineAlign,
  type TimelineItem,
  type TimelineOrientation,
} from './timeline.component';

const ITEMS: TimelineItem[] = [
  { title: 'Ordered', description: 'Paid by card', date: '10:30' },
  { title: 'Shipped', date: '15 October, 14:00', icon: 'mi mi-delivery', severity: 'success' },
  { title: 'Delivered', color: 'rgb(1, 2, 3)' },
];

@Component({
  imports: [TimelineComponent],
  template: `
    <div [dir]="dir()" [style.width]="width()">
      <m-timeline
        [items]="items()"
        [orientation]="orientation()"
        [align]="align()"
        ariaLabel="History"
      />
    </div>
  `,
})
class Host {
  readonly items = signal(ITEMS);
  readonly orientation = signal<TimelineOrientation>('vertical');
  readonly align = signal<TimelineAlign>('start');
  readonly dir = signal('ltr');
  readonly width = signal('600px');
}

@Component({
  imports: [TimelineComponent],
  template: `
    <m-timeline [items]="items">
      <ng-template #marker let-index="index">{{ index + 1 }}</ng-template>
      <ng-template #opposite let-item>on {{ item.date }}</ng-template>
      <ng-template #item let-item>{{ item.title }}!</ng-template>
    </m-timeline>
  `,
})
class TemplatesHost {
  readonly items = ITEMS.slice(0, 2);
}

const center = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};
const markers = () => findAll('.dot, m-icon').map(center);
// Side of each title from its marker
const sides = (axis: 'x' | 'y') =>
  findAll('.title').map((title, i) => (center(title)[axis] < markers()[i][axis] ? 'before' : 'after'));

describe('TimelineComponent', () => {
  it('lists the items in order, with a line between them', async () => {
    await render(Host);
    expect(find('ol').getAttribute('aria-label')).toBe('History');
    expect(findAll('.title').map((title) => title.innerText)).toEqual([
      'Ordered',
      'Shipped',
      'Delivered',
    ]);
    expect(findAll('.description').map((text) => text.innerText)).toEqual(['Paid by card']);
    expect(findAll('.opposite').map((date) => date.innerText)).toEqual([
      '10:30',
      '15 October, 14:00',
    ]);
    expect(findAll('.line').length).toBe(2);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it('shows an icon or a dot, in the color of the item', async () => {
    await render(Host);
    expect(findAll('.dot').length).toBe(2);
    expect(find('m-icon').classList).toContain('icon-success');
    expect(getComputedStyle(findAll('.dot')[1]).borderTopColor).toBe('rgb(1, 2, 3)');
  });

  it('keeps the markers on one line, level with the titles', async () => {
    const fixture = await render(Host);
    for (const align of ['start', 'end', 'alternate'] as const) {
      fixture.componentInstance.align.set(align);
      await fixture.whenStable();
      const points = markers();
      for (const { x } of points) expect(x).toBeCloseTo(points[0].x, 0);
      findAll('.title').forEach((title, i) => expect(center(title).y).toBeCloseTo(points[i].y, 0));
    }
  });

  it('puts the contents on the side of align', async () => {
    const fixture = await render(Host);
    for (const [orientation, axis] of [['vertical', 'x'], ['horizontal', 'y']] as const) {
      fixture.componentInstance.orientation.set(orientation);
      fixture.componentInstance.align.set('start');
      await fixture.whenStable();
      expect(sides(axis)).toEqual(['after', 'after', 'after']);
      fixture.componentInstance.align.set('end');
      await fixture.whenStable();
      expect(sides(axis)).toEqual(['before', 'before', 'before']);
      fixture.componentInstance.align.set('alternate');
      await fixture.whenStable();
      expect(sides(axis)).toEqual(['after', 'before', 'after']);
    }
  });

  it('is mirrored in right-to-left pages', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.dir.set('rtl');
    await fixture.whenStable();
    expect(sides('x')).toEqual(['before', 'before', 'before']);
  });

  it('scrolls when horizontal without enough room, also with the keyboard', async () => {
    const fixture = await render(Host);
    expect(find('ol').hasAttribute('tabindex')).toBe(false);
    fixture.componentInstance.orientation.set('horizontal');
    await fixture.whenStable();
    const points = markers();
    for (const { y } of points) expect(y).toBeCloseTo(points[0].y, 0);
    expect(find('ol').scrollWidth).toBe(find('ol').clientWidth);
    fixture.componentInstance.width.set('300px');
    await fixture.whenStable();
    expect(find('ol').scrollWidth).toBeGreaterThan(300);
    expect(find('m-timeline').offsetWidth).toBe(300);
    find('ol').focus();
    expect(document.activeElement).toBe(find('ol'));
    expect(await accessibilityProblems()).toEqual([]);
  });

  it('takes templates for the content, the date and the marker', async () => {
    await render(TemplatesHost);
    const texts = (selector: string) => findAll(selector).map((other) => other.innerText.trim());
    expect(texts('.content')).toEqual(['Ordered!', 'Shipped!']);
    expect(texts('.opposite')).toEqual(['on 10:30', 'on 15 October, 14:00']);
    expect(texts('.marker')).toEqual(['1', '2']);
    expect(findAll('.dot, m-icon').length).toBe(0);
  });
});
