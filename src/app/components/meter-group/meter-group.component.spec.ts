import { Component, signal } from '@angular/core';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { MeterGroupComponent, type MeterGroupItem } from './meter-group.component';

@Component({
  imports: [MeterGroupComponent],
  template: `
    <m-meter-group
      style="width: 400px"
      label="Disk usage"
      [items]="items()"
      [max]="max()"
      [showLegend]="showLegend()"
    />
  `,
})
class Host {
  readonly items = signal<MeterGroupItem[]>([
    { label: 'Apps', value: 50 },
    { label: 'Media', value: 25, color: 'rgb(1, 2, 3)' },
  ]);
  readonly max = signal(200);
  readonly showLegend = signal(true);
}

const widths = () =>
  findAll('.meter').map((meter) => {
    meter.style.transition = 'none';
    return Math.round(meter.getBoundingClientRect().width);
  });
const texts = () => findAll('m-meter-group li').map((item) => item.textContent!.trim());

describe('MeterGroupComponent', () => {
  it('gives each item its share of max', async () => {
    await render(Host);
    expect(widths()).toEqual([100, 50]);
    expect(texts()).toEqual(['Apps (25%)', 'Media (13%)']);
  });

  it('uses the color of the item, in the bar and in the legend', async () => {
    await render(Host);
    for (const part of ['.meter', '.dot']) {
      const colors = findAll(part).map((element) => getComputedStyle(element).backgroundColor);
      expect(colors[1]).toBe('rgb(1, 2, 3)');
      expect(colors[0]).not.toBe(colors[1]);
    }
  });

  it('shows the icon of the item instead of its dot', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.items.set([
      { label: 'Apps', value: 50, icon: 'mi mi-star', color: 'rgb(1, 2, 3)' },
      { label: 'Media', value: 25 },
    ]);
    await fixture.whenStable();
    const [first, second] = findAll('m-meter-group li');
    expect(first.querySelector('.dot')).toBeNull();
    expect(getComputedStyle(first.querySelector('i.mi-star')!).color).toBe('rgb(1, 2, 3)');
    expect(second.querySelector('.dot')).not.toBeNull();
    expect(second.querySelector('i')).toBeNull();
    expect(texts()).toEqual(['Apps (25%)', 'Media (13%)']);
  });

  it('stays in the bar when the total is above max', async () => {
    const fixture = await render(Host);
    findAll('.meter').forEach((meter) => (meter.style.transition = 'none'));
    fixture.componentInstance.max.set(50);
    await fixture.whenStable();
    const [first, second] = widths();
    expect(first + second).toBe(400);
    expect(texts()).toEqual(['Apps (100%)', 'Media (50%)']);
  });

  it('ignores negative values and a max of 0', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.items.set([{ label: 'Apps', value: -5 }]);
    await fixture.whenStable();
    expect(texts()).toEqual(['Apps (0%)']);
    fixture.componentInstance.items.set([{ label: 'Apps', value: 5 }]);
    fixture.componentInstance.max.set(0);
    await fixture.whenStable();
    expect(texts()).toEqual(['Apps (0%)']);
  });

  it('keeps the items for screen readers without the legend', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.showLegend.set(false);
    await fixture.whenStable();
    expect(find('m-meter-group ul').className).toBe('visually-hidden');
    expect(find('m-meter-group ul').getAttribute('aria-label')).toBe('Disk usage');
    expect(texts()).toHaveLength(2);
    expect(await accessibilityProblems()).toEqual([]);
  });
});
