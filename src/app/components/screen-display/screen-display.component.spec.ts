import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { ScreenDisplayRowComponent } from './screen-display-row.component';
import { ScreenDisplayWidgetComponent } from './screen-display-widget.component';
import { ScreenDisplayComponent } from './screen-display.component';
import {
  mergeScreenDisplayLayout,
  parseScreenDisplayCols,
  type ScreenDisplayBreakpoints,
  type ScreenDisplayLayout,
} from './screen-layouts';

@Component({
  imports: [ScreenDisplayComponent, ScreenDisplayRowComponent, ScreenDisplayWidgetComponent],
  template: `
    <div [style.width.px]="width()">
      <m-screen-display [(layout)]="layout">
        <m-screen-display-row key="top" [breakpoints]="breakpoints()">
          <m-screen-display-widget key="a" label="Sales" cols="col-4 col-md-6 col-sm-12">
            <input id="name" aria-label="Name" />
            <canvas width="20" height="20"></canvas>
          </m-screen-display-widget>
          <m-screen-display-widget key="b" label="Visits" cols="col-4 col-md-6 col-sm-12">
            <label><input type="radio" name="choice" checked />One</label>
          </m-screen-display-widget>
          <m-screen-display-widget key="c" cols="col-4 col-md-6 col-sm-12"
            >C</m-screen-display-widget
          >
        </m-screen-display-row>
        <m-screen-display-row>
          <m-screen-display-widget key="d" label="Table" cols="col-12"
            ><div style="height: 250px">D</div></m-screen-display-widget
          >
          @if (more()) {
            <m-screen-display-widget key="e" label="More" cols="col-6">E</m-screen-display-widget>
          }
        </m-screen-display-row>
      </m-screen-display>
    </div>
  `,
})
class HostComponent {
  readonly layout = signal<ScreenDisplayLayout>([]);
  readonly width = signal(1100);
  readonly more = signal(false);
  readonly breakpoints = signal<Partial<ScreenDisplayBreakpoints>>({});
}

type Point = { x: number; y: number };
const PAGE = 'm-screen-display > .row';
const DIALOG = '.stage > .row';
const keys = (rows: string, item: string) =>
  findAll(rows).map((row) =>
    [...row.querySelectorAll<HTMLElement>(item)].map((element) => element.dataset['key']).join(''),
  );
const onPage = () => keys(PAGE, ':scope > .widget');
const inDialog = () => keys(DIALOG, '.tile');
const tile = (key: string) => find(`.stage .tile[data-key="${key}"]`);
const button = (label: string) => find<HTMLButtonElement>(`.stage button[aria-label="${label}"]`);
const action = (text: string) =>
  findAll('m-screen-display button').find((element) => element.innerText.trim() === text)!;
const box = (element: HTMLElement) => element.getBoundingClientRect();
const at = (element: HTMLElement, x = 0.5, y = 0.5): Point => {
  const { left, top, width, height } = box(element);
  return { x: left + width * x, y: top + height * y };
};
const frames = async () => {
  for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
};

async function open() {
  await userEvent.click(action('Modify'));
  await expect.poll(() => findAll('.stage .picture > *').length).toBe(4);
  // The dialog moves while it opens
  await Promise.all(
    find('dialog')
      .getAnimations()
      .map((animation) => animation.finished),
  );
  await frames();
}

// Events of the page, to look at the rows in the middle of a drag
function press(element: HTMLElement, from = at(element), pointerType = 'mouse') {
  // The pointer is not a real one
  element.setPointerCapture = () => {};
  find('.stage').setPointerCapture = () => {};
  const init = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType };
  const send = async (type: string, target: EventTarget, { x, y }: Point) => {
    target.dispatchEvent(new PointerEvent(type, { ...init, clientX: x, clientY: y }));
    await frames();
  };
  void send('pointerdown', element, from);
  return {
    moveTo: (point: Point) => send('pointermove', document.body, point),
    release: (point: Point) => send('pointerup', document.body, point),
  };
}

describe('screen layouts', () => {
  it('reads the columns, each size taking the larger one by default', () => {
    expect(parseScreenDisplayCols('col-3 col-md-6 col-sm-12')).toEqual({ lg: 3, md: 6, sm: 12 });
    expect(parseScreenDisplayCols('col-3')).toEqual({ lg: 3, md: 3, sm: 3 });
    expect(parseScreenDisplayCols('col-sm-6 other')).toEqual({ lg: 12, md: 12, sm: 6 });
    expect(parseScreenDisplayCols('col-40 col-md-0')).toEqual({ lg: 12, md: 1, sm: 1 });
  });

  it('keeps the widgets of the template only, and adds the new ones at the end', () => {
    const row = (key: string, widgets: string[]) => ({
      key,
      widgets: widgets.map((name) => ({ key: name, cols: 'col-6' })),
    });
    const template = [row('one', ['a', 'b']), row('two', ['c'])];
    const merge = (saved: ScreenDisplayLayout) =>
      mergeScreenDisplayLayout(template, saved).map(
        ({ key, widgets }) => `${key}: ${widgets.map((widget) => widget.key).join('')}`,
      );
    expect(merge([])).toEqual(['one: ab', 'two: c']);
    expect(merge([row('two', ['c', 'gone']), row('one', ['gone']), row('x', ['a', 'c'])])).toEqual([
      'two: c',
      'x: a',
      'one: b',
    ]);
  });
});

describe('ScreenDisplayComponent', () => {
  it('shows the widgets in columns that follow its width', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(onPage()).toEqual(['abc', 'd']);
    const widget = find('.widget[data-key="a"]');
    const share = () => box(widget).width / box(find(PAGE)).width;
    expect(share()).toBeCloseTo(1 / 3, 1);
    host.width.set(800);
    await expect.poll(share).toBeCloseTo(1 / 2, 1);
    host.width.set(400);
    await expect.poll(share).toBe(1);
  });

  it('has its own breakpoints in each row', async () => {
    const { componentInstance: host } = await render(HostComponent);
    const share = (key: string) =>
      Math.round((box(find(`.widget[data-key="${key}"]`)).width / box(find(PAGE)).width) * 12);
    host.layout.set([
      { key: 'top', widgets: [{ key: 'a', cols: 'col-4 col-md-6 col-sm-12' }] },
      { widgets: [{ key: 'b', cols: 'col-4 col-md-6 col-sm-12' }] },
    ]);
    host.breakpoints.set({ md: 1200, sm: 900 });
    const shares = () => [share('a'), share('b')];
    await expect.poll(shares).toEqual([6, 4]);
    host.width.set(1300);
    await expect.poll(shares).toEqual([4, 4]);
    host.width.set(800);
    await expect.poll(shares).toEqual([12, 6]);
    // The other one keeps its default
    host.breakpoints.set({ sm: 500 });
    await expect.poll(shares).toEqual([6, 6]);
    host.width.set(1000);
    await expect.poll(shares).toEqual([4, 4]);
    host.breakpoints.set({});
    await expect.poll(shares).toEqual([4, 4]);
  });

  it('opens the dialog with each row at its size, and keeps the breakpoints of the rows', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.breakpoints.set({ md: 1200 });
    await frames();
    await open();
    expect(find('m-selectbutton').innerText).toContain('This screen');
    expect(findAll('.stage .row-size').map((size) => size.innerText)).toEqual(['Medium', 'Large']);
    const ranges = () => findAll('.stage .row-range').map((range) => range.innerText);
    expect(ranges()).toEqual(['640 – 1199px', '≥ 992px']);
    expect(tile('a').style.gridColumn).toBe('span 6');
    expect(await accessibilityProblems()).toEqual([]);
    await userEvent.click(button('Make Sales wider'));
    expect(find('[aria-live]').textContent).toBe('Sales: 7 of 12 columns');

    await userEvent.click(action('Small'));
    await expect.poll(ranges).toEqual(['< 640px', '< 640px']);
    await userEvent.click(action('This screen'));
    await expect.poll(ranges).toEqual(['640 – 1199px', '≥ 992px']);

    // In the other row, it takes the columns of its size. A new row is like the one it comes from
    const drag = press(tile('b'));
    await drag.moveTo(at(tile('d'), 0.5, 0.2));
    expect(find('.placeholder').style.gridColumn).toBe('span 4');
    await drag.release(at(find('.placeholder')));
    button('Move Widget 3').focus();
    await userEvent.keyboard('{ArrowUp}');
    await expect.poll(inDialog).toEqual(['c', 'a', 'bd']);
    await userEvent.click(action('Save'));
    await expect.poll(onPage).toEqual(['c', 'a', 'bd']);
    expect(host.layout().map(({ key }) => key)).toEqual(['top', 'top', 'row-2']);
    expect(host.layout()[1].widgets[0].cols).toBe('col-4 col-md-7 col-sm-12');

    // The added row takes the breakpoints of its first widget
    await open();
    await userEvent.click(action('Add a row'));
    button('Move Visits').focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(inDialog).toEqual(['c', 'a', 'd', 'b']);
    await userEvent.click(action('Save'));
    await expect.poll(() => host.layout().at(-1)?.key).toBe('row-2');
  });

  it('moves the same widgets when the layout changes', async () => {
    const { componentInstance: host } = await render(HostComponent);
    const input = find<HTMLInputElement>('#name');
    input.value = 'Ann';
    host.layout.set([
      { widgets: [{ key: 'd', cols: 'col-6' }] },
      { widgets: [{ key: 'a', cols: 'col-6' }] },
    ]);
    await expect.poll(onPage).toEqual(['d', 'a', 'bc']);
    expect(find<HTMLInputElement>('#name')).toBe(input);
    expect(input.value).toBe('Ann');
    host.more.set(true);
    await expect.poll(onPage).toEqual(['d', 'a', 'bc', 'e']);
  });

  it('shows copies of the widgets in the dialog, that change nothing on the page', async () => {
    const { componentInstance: host } = await render(HostComponent);
    const canvas = find<HTMLCanvasElement>('canvas');
    canvas.getContext('2d')!.fillRect(0, 0, 20, 20);
    await open();
    expect(inDialog()).toEqual(['abc', 'd']);
    const copy = tile('a').querySelector('canvas')!;
    expect(copy.getContext('2d')!.getImageData(5, 5, 1, 1).data[3]).toBe(255);
    expect(findAll('#name')).toHaveLength(1);
    expect(find<HTMLInputElement>('.widget input[name=choice]').checked).toBe(true);
    expect(tile('c').innerText).toContain('Widget 3');
    // A tall widget is seen whole
    const picture = tile('d').querySelector<HTMLElement>('.picture')!;
    expect(box(picture).bottom).toBeCloseTo(box(picture.parentElement!).bottom, 0);
    expect(await accessibilityProblems()).toEqual([]);

    await userEvent.click(button('Make Sales wider'));
    await userEvent.click(action('Cancel'));
    await expect.poll(() => find<HTMLDialogElement>('dialog').open).toBe(false);
    expect(host.layout()).toEqual([]);
    expect(document.activeElement).toBe(action('Modify'));
    // The dialog starts again from the page
    await open();
    expect(find('.stage .tile .count').innerText).toBe('4/12');
  });

  it('drags a widget to another place of its row, then saves', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await open();
    const size = box(tile('a'));
    const drag = press(tile('a'));
    await drag.moveTo(at(tile('b'), 0.9));
    const preview = box(find('.preview'));
    expect(preview.width).toBeCloseTo(size.width, 0);
    expect(preview.height).toBeCloseTo(size.height, 0);
    expect(find('.preview .picture').childElementCount).toBe(1);
    expect(box(find('.placeholder')).width).toBeCloseTo(size.width, 0);
    expect(await accessibilityProblems()).toEqual([]);
    await drag.release(at(find('.placeholder')));
    expect(inDialog()).toEqual(['bac', 'd']);
    expect(onPage()).toEqual(['abc', 'd']);
    expect(find('[aria-live]').textContent).toBe('Sales moved to row 1, position 2 of 3');

    await userEvent.click(action('Save'));
    await expect.poll(onPage).toEqual(['bac', 'd']);
    expect(host.layout()[0].key).toBe('top');
    expect(host.layout()[0].widgets[0]).toEqual({ key: 'b', cols: 'col-4 col-md-6 col-sm-12' });
  });

  it('drags to another row, and between two rows for a new one', async () => {
    await render(HostComponent);
    await open();
    // Above the table, that takes the whole line
    let drag = press(tile('a'));
    await drag.moveTo(at(tile('d'), 0.5, 0.2));
    await drag.release(at(find('.placeholder')));
    expect(inDialog()).toEqual(['bc', 'ad']);

    drag = press(tile('c'));
    const between = () => {
      const [first, second] = findAll(DIALOG).map(box);
      return { x: first.left + 50, y: (first.bottom + second.top) / 2 };
    };
    await drag.moveTo(between());
    expect(find('.row.new').innerText).toContain('New row');
    // It doesn't flicker when the pointer stays
    await frames();
    await drag.release(at(find('.row.new')));
    expect(inDialog()).toEqual(['b', 'c', 'ad']);

    // Under the table: its height counts, not the side of the pointer
    drag = press(tile('a'));
    await drag.moveTo(at(tile('d'), 0.2, 0.8));
    await drag.release(at(find('.placeholder')));
    expect(inDialog()).toEqual(['b', 'c', 'da']);

    // The row goes with its last widget
    drag = press(tile('b'));
    await drag.moveTo(at(tile('c'), 0.1));
    await drag.release(at(find('.placeholder')));
    expect(inDialog()).toEqual(['bc', 'da']);
  });

  it('changes the columns with the edge, for the size that is shown', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await open();
    const handle = tile('a').querySelector<HTMLElement>('.handle')!;
    const column = box(tile('a').parentElement!).width / 12;
    const from = at(handle);
    const drag = press(handle, from);
    await drag.moveTo({ x: from.x + column * 2, y: from.y });
    expect(tile('a').style.gridColumn).toBe('span 6');
    expect(findAll('.preview')).toHaveLength(0);
    await drag.release({ x: from.x + column * 2, y: from.y });
    expect(find('[aria-live]').textContent).toBe('Sales: 6 of 12 columns');

    await userEvent.click(action('Medium'));
    await expect.poll(() => tile('b').style.gridColumn).toBe('span 6');
    await userEvent.click(button('Make Visits narrower'));
    await userEvent.click(action('Save'));
    await expect.poll(() => host.layout().length).toBe(2);
    expect(
      host
        .layout()[0]
        .widgets.slice(0, 2)
        .map(({ cols }) => cols),
    ).toEqual(['col-6 col-md-6 col-sm-12', 'col-4 col-md-5 col-sm-12']);
  });

  it('cancels a drag with Escape, without closing the dialog', async () => {
    await render(HostComponent);
    await open();
    const drag = press(tile('a'));
    await drag.moveTo(at(tile('d')));
    await userEvent.keyboard('{Escape}');
    expect(findAll('.preview, .placeholder')).toHaveLength(0);
    await drag.release(at(tile('d')));
    expect(inDialog()).toEqual(['abc', 'd']);

    const handle = tile('a').querySelector<HTMLElement>('.handle')!;
    const { x, y } = at(handle);
    await press(handle).moveTo({ x: x + 300, y });
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => tile('a').style.gridColumn).toBe('span 4');
    expect(find<HTMLDialogElement>('dialog').open).toBe(true);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => find<HTMLDialogElement>('dialog').open).toBe(false);
  });

  it('scrolls with a finger, and drags after a long press', async () => {
    await render(HostComponent);
    await open();
    const scroll = press(tile('a'), undefined, 'touch');
    await scroll.moveTo(at(tile('d')));
    await scroll.release(at(tile('d')));
    expect(inDialog()).toEqual(['abc', 'd']);
    const drag = press(tile('a'), undefined, 'touch');
    await expect.poll(() => findAll('.preview').length).toBe(1);
    await drag.moveTo(at(tile('c'), 0.9));
    await drag.release(at(find('.placeholder')));
    expect(inDialog()).toEqual(['bca', 'd']);
  });

  it('drags with the real mouse', async () => {
    await render(HostComponent);
    await open();
    await userEvent.dragAndDrop(tile('a'), tile('c'), { steps: 10 });
    await expect.poll(() => inDialog()[0]).not.toBe('abc');
  });

  it('works with the keyboard', async () => {
    await render(HostComponent);
    await open();
    button('Move Sales').focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(inDialog).toEqual(['bac', 'd']);
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(inDialog).toEqual(['bc', 'da']);
    await expect.poll(() => document.activeElement).toBe(button('Move Sales'));
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(inDialog).toEqual(['bc', 'd', 'a']);
    // Alone in the last row: it is already there
    await expect.poll(() => document.activeElement).toBe(button('Move Sales'));
    await userEvent.keyboard('{ArrowDown}');
    expect(inDialog()).toEqual(['bc', 'd', 'a']);
  });

  it('adds, moves and deletes rows, and goes back to the template', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await open();
    await userEvent.click(action('Add a row'));
    await expect.poll(inDialog).toEqual(['abc', 'd', '']);
    expect(await accessibilityProblems()).toEqual([]);
    await userEvent.click(button('Delete: Row 3'));
    await expect.poll(inDialog).toEqual(['abc', 'd']);
    await userEvent.click(action('Add a row'));
    await userEvent.click(button('Move up: Row 2'));
    await expect.poll(inDialog).toEqual(['d', 'abc', '']);
    // The first one can't go higher
    await expect.poll(() => document.activeElement).toBe(button('Move down: Row 1'));
    await userEvent.click(action('Save'));
    await expect.poll(onPage).toEqual(['d', 'abc']);
    expect(host.layout()).toHaveLength(2);

    await open();
    await userEvent.click(action('Reset'));
    await userEvent.click(action('Save'));
    await expect.poll(onPage).toEqual(['abc', 'd']);
    expect(host.layout()).toEqual([]);
  });
});
