import { Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import {
  HeaderNavComponent,
  type HeaderNavItem,
  type HeaderNavItemClick,
} from './header-nav.component';

@Component({
  imports: [HeaderNavComponent],
  template: `
    <m-header-nav [items]="items" [(active)]="active" (itemClick)="onClick($event)">
      <ng-template #logo><b id="logo">Logo</b></ng-template>
      <ng-template #actions let-mobile
        ><b id="actions">{{ mobile ? 'S' : 'Sam' }}</b></ng-template
      >
    </m-header-nav>
  `,
})
class Host {
  readonly items: HeaderNavItem[] = [
    { label: 'Home', icon: 'mi mi-home-1', href: '#home' },
    {
      label: 'Shop',
      items: [{ label: 'Carts' }, { label: 'Orders', items: [{ label: 'Late', href: '#late' }] }],
    },
    { label: 'Billing', disabled: true },
  ];
  readonly active = signal('#home');
  readonly clicks: string[] = [];

  onClick({ item, event }: HeaderNavItemClick) {
    event.preventDefault();
    this.clicks.push(item.label);
  }
}

@Component({
  imports: [HeaderNavComponent],
  template: `
    <m-header-nav [items]="items()">
      <ng-template #logo><b id="logo">Logo</b></ng-template>
      <ng-template #left let-mobile
        ><b id="left">{{ mobile ? 'S' : 'Shop' }}</b></ng-template
      >
      <ng-template #actions><b id="actions">Sam</b></ng-template>
    </m-header-nav>
  `,
})
class LeftHost {
  readonly items = signal<HeaderNavItem[]>([]);
}

const item = (label: string) => byText('m-header-nav .item', label);
const click = async (fixture: ComponentFixture<unknown>, element: HTMLElement) => {
  element.click();
  await fixture.whenStable();
};
const openDrawer = async () => {
  await page.viewport(500, 800);
  const fixture = await render(Host);
  // As a real click does
  find('.toggle button').focus();
  await click(fixture, find('.toggle button'));
  return fixture;
};

describe('HeaderNavComponent', () => {
  afterEach(() => page.viewport(1200, 800));

  it('has the logo, the items, then the actions', async () => {
    await render(Host);
    const left = (selector: string) => find(selector).getBoundingClientRect().left;
    expect(left('#logo')).toBeLessThan(left('.bar'));
    expect(left('.bar')).toBeLessThan(left('#actions'));
    expect(find('#actions').textContent).toBe('Sam');
    expect(findAll('.toggle')).toHaveLength(0);
    expect(find('.bar').getAttribute('aria-label')).toBe('Main navigation');
    expect(await accessibilityProblems()).toEqual([]);
  });

  it('has #left next to the logo, over the free space when there are no items', async () => {
    const fixture = await render(LeftHost);
    const box = (selector: string) => find(selector).getBoundingClientRect();
    expect(findAll('.bar')).toHaveLength(0);
    expect(box('.left').left).toBeGreaterThan(box('#logo').right);
    expect(box('.actions').left - box('.left').right).toBeLessThan(20);
    expect(find('#left').textContent).toBe('Shop');

    fixture.componentInstance.items.set([{ label: 'Home' }]);
    await fixture.whenStable();
    expect(box('.left').width).toBeCloseTo(box('#left').width, 0);
    expect(box('.bar').left).toBeGreaterThan(box('.left').right);

    await page.viewport(500, 800);
    await vi.waitFor(() => expect(find('#left').textContent).toBe('S'));
  });

  it('marks the current item', async () => {
    const fixture = await render(Host);
    expect(item('Home').getAttribute('aria-current')).toBe('page');
    await click(fixture, item('Billing'));
    expect(fixture.componentInstance.active()).toBe('#home');
    fixture.componentInstance.active.set('#late');
    await fixture.whenStable();
    expect(item('Shop').classList.contains('active')).toBe(true);
    expect(item('Home').hasAttribute('aria-current')).toBe(false);
  });

  it('keeps the current item when the link opens elsewhere', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.active.set('');
    item('Home').dispatchEvent(
      new MouseEvent('click', { ctrlKey: true, bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
    expect(fixture.componentInstance.clicks).toEqual(['Home']);
    expect(fixture.componentInstance.active()).toBe('');
  });

  it('opens the items under another one in a menu', async () => {
    const fixture = await render(Host);
    await click(fixture, item('Shop'));
    expect(item('Shop').getAttribute('aria-expanded')).toBe('true');
    expect(await accessibilityProblems()).toEqual([]);
    await click(fixture, byText('m-menu .item', 'Carts'));
    expect(fixture.componentInstance.active()).toBe('Carts');
    expect(fixture.componentInstance.clicks).toEqual(['Carts']);
    expect(item('Shop').getAttribute('aria-expanded')).toBe('false');
  });

  it('picks an item of a submenu', async () => {
    const fixture = await render(Host);
    await click(fixture, item('Shop'));
    await click(fixture, byText('m-menu .item', 'Orders'));
    const [menu, submenu] = findAll('m-menu .panel').map((panel) => panel.getBoundingClientRect());
    expect(submenu.left - menu.right).toBeCloseTo(4);
    await click(fixture, byText('m-menu .item', 'Late'));
    expect(fixture.componentInstance.active()).toBe('#late');
    expect(location.hash).not.toBe('#late');
  });

  it('has the items in a drawer on mobile, that closes on a pick', async () => {
    const fixture = await openDrawer();
    expect(find('#actions').textContent).toBe('S');
    expect(findAll('.bar')).toHaveLength(0);
    expect(findAll('.side .item')).toHaveLength(3);
    expect(await accessibilityProblems()).toEqual([]);
    await click(fixture, item('Shop'));
    expect(findAll('.side .item')).toHaveLength(5);
    expect(findAll('m-drawer')).toHaveLength(1);
    await click(fixture, item('Carts'));
    expect(fixture.componentInstance.active()).toBe('Carts');
    await vi.waitFor(() => expect(findAll('m-drawer')).toHaveLength(0));
    expect(document.activeElement).toBe(find('.toggle button'));
  });

  it('opens the items around the current one in the drawer', async () => {
    const fixture = await openDrawer();
    fixture.componentInstance.active.set('#late');
    await fixture.whenStable();
    expect(findAll('.side .item').map((element) => element.innerText.trim())).toEqual([
      'Home',
      'Shop',
      'Carts',
      'Orders',
      'Late',
      'Billing',
    ]);
  });

  it('closes the drawer when the screen gets wider', async () => {
    const fixture = await openDrawer();
    await page.viewport(1200, 800);
    await vi.waitFor(() => expect(findAll('.bar')).toHaveLength(1));
    await fixture.whenStable();
    expect(findAll('m-drawer')).toHaveLength(0);
  });
});
