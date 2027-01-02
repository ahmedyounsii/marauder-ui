import { Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { SidebarComponent, type SidebarItem } from './sidebar.component';

@Component({
  imports: [SidebarComponent],
  template: `
    <m-sidebar
      style="--m-sidebar-height: 500px"
      [items]="items"
      [expandOnHover]="hover()"
      [(collapsed)]="collapsed"
      [(active)]="active"
    >
      <ng-template #logo><b id="logo">Logo</b></ng-template>
      <ng-template #footer let-collapsed
        ><b id="footer">{{ collapsed ? 'S' : 'Sam' }}</b></ng-template
      >
    </m-sidebar>
  `,
})
class Host {
  readonly items: SidebarItem[] = [
    { label: 'Home', icon: 'mi mi-home-1', href: '#home' },
    { label: 'événements', id: 'events' },
    { label: 'Billing', disabled: true },
  ];
  readonly hover = signal(false);
  readonly collapsed = signal(false);
  readonly active = signal('#home');
}

@Component({
  imports: [SidebarComponent],
  template: `<m-sidebar collapsed [items]="[{ label: 'Home' }]" />`,
})
class DefaultHost {}

@Component({
  imports: [SidebarComponent],
  template: `<m-sidebar
    [items]="items"
    [(active)]="active"
    [(collapsed)]="collapsed"
    [expandOnHover]="false"
  />`,
})
class NestedHost {
  readonly items: SidebarItem[] = [
    { label: 'Shop', items: [{ label: 'Orders', items: [{ label: 'Late' }] }, { label: 'Carts' }] },
    { label: 'Files', items: [{ label: 'Quotes' }] },
  ];
  readonly active = signal('');
  readonly collapsed = signal(false);
}

@Component({
  imports: [SidebarComponent],
  template: `<m-sidebar [items]="items" [iconTile]="tile()" [collapsed]="collapsed()" />`,
})
class TileHost {
  readonly items: SidebarItem[] = [
    { label: 'Home', icon: 'mi mi-home-1', color: 'rgb(1, 2, 3)' },
    { label: 'Orders', icon: 'mi mi-cart-1' },
    { label: 'Files' },
  ];
  readonly tile = signal(false);
  readonly collapsed = signal(false);
}

const toggle = () => find('.toggle button');
const texts = () => findAll('m-sidebar .item').map((item) => item.textContent!.trim());
const compact = () => find('.panel').classList.contains('compact');
const over = async (
  fixture: ComponentFixture<unknown>,
  selector = 'm-sidebar nav',
  pointerType = 'mouse',
) => {
  find(selector).dispatchEvent(new PointerEvent('pointerover', { pointerType, bubbles: true }));
  await fixture.whenStable();
};
const leave = async (fixture: ComponentFixture<unknown>) => {
  find('.panel').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
  await fixture.whenStable();
};
const click = async (fixture: ComponentFixture<unknown>, element: HTMLElement) => {
  element.click();
  await fixture.whenStable();
};
const type = async (fixture: ComponentFixture<unknown>, text: string) => {
  const field = find<HTMLInputElement>('m-sidebar input');
  field.value = text;
  field.dispatchEvent(new Event('input'));
  await fixture.whenStable();
};

describe('SidebarComponent', () => {
  // The mouse stays where the spec before left it, and would open a sidebar drawn under it
  beforeEach(() => userEvent.hover(document.documentElement, { position: { x: 1190, y: 790 } }));

  it('has the button on the right of the logo, and only keeps the button when collapsed', async () => {
    const fixture = await render(Host);
    expect(toggle().getBoundingClientRect().left).toBeGreaterThan(
      find('#logo').getBoundingClientRect().right,
    );
    expect(toggle().getAttribute('aria-label')).toBe('Collapse the menu');
    await click(fixture, toggle());
    expect(fixture.componentInstance.collapsed()).toBe(true);
    expect(toggle().getAttribute('aria-label')).toBe('Expand the menu');
    expect(find('#logo').checkVisibility()).toBe(false);
    expect(find('m-sidebar input').checkVisibility()).toBe(false);
    await click(fixture, toggle());
    expect(find('#logo').checkVisibility()).toBe(true);
  });

  it('shows the icon when collapsed, or the first letter without one', async () => {
    const fixture = await render(Host);
    expect(findAll('.letter')).toHaveLength(0);
    fixture.componentInstance.collapsed.set(true);
    await fixture.whenStable();
    expect(findAll('.letter').map((letter) => letter.textContent)).toEqual(['É', 'B']);
    expect(findAll('m-sidebar .item i.mi-home-1')).toHaveLength(1);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it('filters the items, but shows all of them when collapsed', async () => {
    const fixture = await render(Host);
    await type(fixture, 'EVEN');
    expect(texts()).toEqual(['événements']);
    await type(fixture, 'zzz');
    expect(texts()).toEqual([]);
    expect(find('m-sidebar .empty').textContent).toBe('No results');
    fixture.componentInstance.collapsed.set(true);
    await fixture.whenStable();
    expect(texts()).toHaveLength(3);
  });

  it('opens on the search field from the collapsed search button', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.collapsed.set(true);
    await fixture.whenStable();
    await click(fixture, find('.search button'));
    expect(fixture.componentInstance.collapsed()).toBe(false);
    expect(document.activeElement).toBe(find('m-sidebar input'));
  });

  it('opens with the mouse over the page, only with expandOnHover', async () => {
    const fixture = await render(Host);
    find('m-sidebar').style.transition = 'none';
    fixture.componentInstance.collapsed.set(true);
    await fixture.whenStable();
    await over(fixture);
    expect(compact()).toBe(true);
    await leave(fixture);

    fixture.componentInstance.hover.set(true);
    await over(fixture, 'm-sidebar nav', 'touch');
    expect(compact()).toBe(true);
    await over(fixture);
    expect(compact()).toBe(false);
    expect(find('m-sidebar').offsetWidth).toBe(64);
    expect(fixture.componentInstance.collapsed()).toBe(true);
    await leave(fixture);
    expect(compact()).toBe(true);
  });

  it('opens with the mouse by default', async () => {
    const fixture = await render(DefaultHost);
    expect(compact()).toBe(true);
    await over(fixture);
    expect(compact()).toBe(false);
  });

  it('does not open from the header, that only keeps it open', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.hover.set(true);
    fixture.componentInstance.collapsed.set(true);
    await fixture.whenStable();
    await over(fixture, '.header');
    await over(fixture, '.toggle button');
    expect(compact()).toBe(true);
    await over(fixture);
    expect(compact()).toBe(false);
    await over(fixture, '.header');
    expect(compact()).toBe(false);
    await leave(fixture);
    expect(compact()).toBe(true);
  });

  it('closes on the button with the mouse still over it', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.hover.set(true);
    await over(fixture);
    await click(fixture, toggle());
    expect(compact()).toBe(true);
  });

  it('stays open while the search field is used', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.hover.set(true);
    fixture.componentInstance.collapsed.set(true);
    await over(fixture);
    find('m-sidebar input').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await leave(fixture);
    expect(compact()).toBe(false);
    find('m-sidebar input').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await fixture.whenStable();
    expect(compact()).toBe(true);
  });

  it('marks the current item', async () => {
    const fixture = await render(Host);
    expect(find('[aria-current]').getAttribute('href')).toBe('#home');
    await click(fixture, byText('m-sidebar .item', 'événements'));
    expect(fixture.componentInstance.active()).toBe('events');
    await click(fixture, byText('m-sidebar .item', 'Billing'));
    expect(fixture.componentInstance.active()).toBe('events');
  });

  it('opens and closes nested items', async () => {
    const fixture = await render(NestedHost);
    const files = () => byText('m-sidebar .item', 'Files');
    expect(texts()).toEqual(['Shop', 'Files']);
    expect(files().getAttribute('aria-expanded')).toBe('false');
    await click(fixture, files());
    expect(texts()).toEqual(['Shop', 'Files', 'Quotes']);
    expect(files().getAttribute('aria-expanded')).toBe('true');
    expect(byText('m-sidebar .item', 'Quotes').offsetHeight).toBe(files().offsetHeight);
    expect(fixture.componentInstance.active()).toBe('');
    expect(await accessibilityProblems()).toEqual([]);
    await click(fixture, byText('m-sidebar .item', 'Quotes'));
    expect(fixture.componentInstance.active()).toBe('Quotes');
    await click(fixture, files());
    expect(texts()).toEqual(['Shop', 'Files']);
    expect(files().classList.contains('active')).toBe(true);
  });

  it('opens the items around the current one', async () => {
    const fixture = await render(NestedHost);
    fixture.componentInstance.active.set('Late');
    await fixture.whenStable();
    expect(texts()).toEqual(['Shop', 'Orders', 'Late', 'Carts', 'Files']);
  });

  it('searches in the nested items', async () => {
    const fixture = await render(NestedHost);
    await type(fixture, 'late');
    expect(texts()).toEqual(['Shop', 'Orders', 'Late']);
    await click(fixture, byText('m-sidebar .item', 'Orders'));
    expect(texts()).toEqual(['Shop', 'Orders']);
    await type(fixture, 'files');
    expect(texts()).toEqual(['Files', 'Quotes']);
    await type(fixture, '');
    expect(texts()).toEqual(['Shop', 'Files']);
  });

  it('expands to show the nested items when collapsed', async () => {
    const fixture = await render(NestedHost);
    fixture.componentInstance.collapsed.set(true);
    await fixture.whenStable();
    expect(texts()).toHaveLength(2);
    await click(fixture, findAll('m-sidebar .item')[1]);
    expect(fixture.componentInstance.collapsed()).toBe(false);
    expect(texts()).toEqual(['Shop', 'Files', 'Quotes']);
  });

  it('gives its color to an icon, in a tile or not', async () => {
    const fixture = await render(TileHost);
    const color = (selector: string) => getComputedStyle(find(selector)).color;
    const paddings = () => findAll('m-sidebar .item').map((item) => getComputedStyle(item).padding);
    expect(findAll('m-sidebar .item m-icon')).toHaveLength(0);
    expect(color('.item .mi-home-1')).toBe('rgb(1, 2, 3)');

    fixture.componentInstance.tile.set(true);
    await fixture.whenStable();
    const tiles = findAll('m-sidebar .item m-icon');
    expect(tiles).toHaveLength(2);
    expect(tiles[0].getBoundingClientRect().width).toBe(28);
    expect(color('.item .mi-home-1')).toBe('rgb(1, 2, 3)');
    expect(color('.item .mi-cart-1')).not.toBe('rgb(1, 2, 3)');

    // Closer to the edge, but not the item without an icon
    expect(paddings()).toEqual(['0px 10px 0px 6px', '0px 10px 0px 6px', '0px 10px']);

    // The letter of an item without an icon stays simple text
    fixture.componentInstance.collapsed.set(true);
    await fixture.whenStable();
    expect(findAll('m-sidebar .item m-icon')).toHaveLength(2);
    expect(find('.letter').textContent).toBe('F');
    expect(paddings()).toEqual(['0px', '0px', '0px']);
    // Without the square
    const tile = find('m-sidebar .item m-icon');
    expect(tile.getBoundingClientRect().width).toBeLessThan(28);
    expect(getComputedStyle(tile).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('tells the footer when it is collapsed', async () => {
    const fixture = await render(Host);
    expect(find('#footer').textContent).toBe('Sam');
    expect(await accessibilityProblems()).toEqual([]);
    await click(fixture, toggle());
    expect(find('#footer').textContent).toBe('S');
  });
});
