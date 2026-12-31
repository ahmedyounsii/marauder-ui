import { Component, signal } from '@angular/core';
import { accessibilityProblems, find, render } from '../../../testing/render';
import { DividerComponent, type DividerOrientation } from './divider.component';

@Component({
  imports: [DividerComponent],
  template: `
    <div style="width: 400px; --m-surface-200: rgb(4, 5, 6)">
      <m-divider [orientation]="orientation()" [color]="color()" [size]="size()" [width]="width()" />
    </div>
  `,
})
class Host {
  readonly orientation = signal<DividerOrientation>('horizontal');
  readonly color = signal<string | undefined>(undefined);
  readonly size = signal<string | undefined>(undefined);
  readonly width = signal<string | undefined>(undefined);
}

const line = () => {
  const { width, height } = find('m-divider').getBoundingClientRect();
  return { width, height, color: getComputedStyle(find('m-divider')).borderTopColor };
};

describe('DividerComponent', () => {
  it('is a full width line of 1px in surface 200 by default', async () => {
    await render(Host);
    expect(line()).toEqual({ width: 400, height: 1, color: 'rgb(4, 5, 6)' });
  });

  it('takes a color, a size and a width', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.color.set('rgb(1, 2, 3)');
    fixture.componentInstance.size.set('3px');
    fixture.componentInstance.width.set('50%');
    await fixture.whenStable();
    expect(line()).toEqual({ width: 200, height: 3, color: 'rgb(1, 2, 3)' });
  });

  it('is as high as its row when vertical, or as long as its width', async () => {
    const fixture = await render(Host);
    const divider = find('m-divider');
    Object.assign(divider.parentElement!.style, {
      display: 'flex',
      alignItems: 'center',
      minHeight: '60px',
    });
    fixture.componentInstance.orientation.set('vertical');
    await fixture.whenStable();
    expect(divider.getAttribute('aria-orientation')).toBe('vertical');
    expect(getComputedStyle(divider).borderLeftColor).toBe('rgb(4, 5, 6)');
    let box = divider.getBoundingClientRect();
    expect([box.width, box.height]).toEqual([1, 60]);

    fixture.componentInstance.size.set('2px');
    fixture.componentInstance.width.set('20px');
    await fixture.whenStable();
    box = divider.getBoundingClientRect();
    expect([box.width, box.height]).toEqual([2, 20]);
    expect(box.top - divider.parentElement!.getBoundingClientRect().top).toBe(20);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it('is an accessible separator', async () => {
    await render(Host);
    expect(find('m-divider').getAttribute('role')).toBe('separator');
    expect(await accessibilityProblems()).toEqual([]);
  });
});
