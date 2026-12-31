import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import {
  OrganizationComponent,
  type OrganizationKey,
  type OrganizationNode,
} from './organization.component';

const NODES: OrganizationNode[] = [
  {
    key: 1,
    name: 'Amy',
    title: 'CEO',
    children: [
      {
        key: 2,
        name: 'Asiya',
        children: [
          { key: 3, name: 'Anna' },
          { key: 4, name: 'Bernardo' },
        ],
      },
      { key: 5, name: 'Onyama', leaf: false },
    ],
  },
];

// The team of Onyama, once loaded
const loaded = (children: OrganizationNode[]): OrganizationNode[] => [
  { ...NODES[0], children: [NODES[0].children![0], { ...NODES[0].children![1], children }] },
];

@Component({
  imports: [OrganizationComponent],
  template: `
    <m-organization
      [nodes]="nodes()"
      [(collapsedKeys)]="collapsed"
      [(loadingKeys)]="loading"
      [selectable]="selectable()"
      [(selection)]="selection"
      (expand)="events.push('expand ' + $event.name)"
      (collapse)="events.push('collapse ' + $event.name)"
      (loadChildren)="events.push('load ' + $event.name)"
    />
    <button id="after" style="position: fixed; right: 0; bottom: 0">After</button>
  `,
})
class HostComponent {
  readonly nodes = signal(NODES);
  readonly collapsed = signal<readonly OrganizationKey[]>([]);
  readonly loading = signal<readonly OrganizationKey[]>([]);
  readonly selectable = signal(false);
  readonly selection = signal<readonly OrganizationKey[]>([]);
  readonly events: string[] = [];
}

@Component({
  imports: [OrganizationComponent],
  template: `
    <m-organization style="width: 250px" [nodes]="nodes()" />
    <button id="after" style="position: fixed; right: 0; bottom: 0">After</button>
  `,
})
class NarrowComponent {
  readonly nodes = signal(NODES);
}

const names = () => findAll('m-organization .name').map((name) => name.textContent);
const button = (name: string) => find(`m-organization button[aria-label="Team of ${name}"]`);
const middle = (element: Element) => {
  const { left, width } = element.getBoundingClientRect();
  return left + width / 2;
};

describe('OrganizationComponent', () => {
  // The mouse stays where it is for the next files, whose components open under it
  afterEach(() => userEvent.hover(find('#after')));

  it('shows everybody, each one centered over their team', async () => {
    await render(HostComponent);
    expect(names()).toEqual(['Amy', 'Asiya', 'Anna', 'Bernardo', 'Onyama']);
    expect(findAll('m-organization button')).toHaveLength(3);
    const [, asiya, anna, bernardo] = findAll('m-organization li');
    const teamMiddle = (middle(anna) + middle(bernardo)) / 2;
    expect(Math.abs(middle(asiya.querySelector('.card')!) - teamMiddle)).toBeLessThan(20);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it('collapses and expands a team', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(button('Asiya').getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(button('Asiya'));
    expect(names()).toEqual(['Amy', 'Asiya', 'Onyama']);
    expect(button('Asiya').getAttribute('aria-expanded')).toBe('false');
    expect(host.collapsed()).toEqual([2]);
    button('Asiya').focus();
    await userEvent.keyboard('{Enter}');
    expect(names()).toHaveLength(5);
    expect(host.collapsed()).toEqual([]);
    expect(host.events).toEqual(['collapse Asiya', 'expand Asiya']);
  });

  it('asks once for the children to load, then shows them', async () => {
    const fixture = await render(HostComponent);
    const host = fixture.componentInstance;
    expect(button('Onyama').getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(button('Onyama'));
    // userEvent waits for the button to be enabled
    button('Onyama').click();
    expect(host.events).toEqual(['load Onyama']);
    expect(host.loading()).toEqual([5]);
    expect(button('Onyama').getAttribute('aria-busy')).toBe('true');

    host.nodes.set(loaded([{ key: 6, name: 'Elwin' }]));
    await fixture.whenStable();
    expect(names()).toContain('Elwin');
    expect(host.loading()).toEqual([]);
    expect(button('Onyama').getAttribute('aria-expanded')).toBe('true');

    // Loaded: closing and opening doesn't ask again
    await userEvent.click(button('Onyama'));
    await userEvent.click(button('Onyama'));
    expect(host.events).toEqual(['load Onyama', 'collapse Onyama', 'expand Onyama']);
  });

  it('shows an icon in its color, or else the avatar', async () => {
    const fixture = await render(HostComponent);
    expect(findAll('m-organization m-avatar')).toHaveLength(5);
    fixture.componentInstance.nodes.set([
      { key: 1, name: 'Sales', icon: 'mi mi-cart-1', severity: 'danger' },
      { key: 2, name: 'Design', icon: 'mi mi-box-1', color: 'rgb(1, 2, 3)' },
    ]);
    await fixture.whenStable();
    expect(findAll('m-organization m-avatar')).toHaveLength(0);
    const [sales, design] = findAll('m-organization m-icon');
    expect(sales.classList).toContain('icon-danger');
    expect(getComputedStyle(design).color).toBe('rgb(1, 2, 3)');
  });

  it('selects a node with everybody under it', async () => {
    const fixture = await render(HostComponent);
    const host = fixture.componentInstance;
    const card = (name: string) => find(`m-organization .select[aria-label="${name}"]`);
    const selected = () => findAll('m-organization .selected .name').map((el) => el.textContent);
    expect(findAll('m-organization .select')).toHaveLength(0);
    host.selectable.set(true);
    await fixture.whenStable();

    await userEvent.click(card('Asiya'));
    expect(selected()).toEqual(['Asiya', 'Anna', 'Bernardo']);
    expect(host.selection()).toEqual([2, 3, 4]);
    expect(card('Anna').getAttribute('aria-pressed')).toBe('true');
    expect(await accessibilityProblems()).toEqual([]);
    // The button that collapses doesn't select
    await userEvent.click(button('Amy'));
    expect(host.selection()).toEqual([2, 3, 4]);

    // Collapsed ones too
    await userEvent.click(card('Amy'));
    expect([...host.selection()].sort()).toEqual([1, 2, 3, 4, 5]);
    await userEvent.click(button('Amy'));

    // Without Anna, the teams above are not whole
    await userEvent.click(card('Anna'));
    expect(selected()).toEqual(['Bernardo', 'Onyama']);

    // Loaded under a selected one
    host.nodes.set(loaded([{ key: 6, name: 'Elwin' }]));
    await fixture.whenStable();
    expect(selected()).toEqual(['Bernardo', 'Onyama', 'Elwin']);
    await userEvent.click(card('Onyama'));
    expect(host.selection()).toEqual([4]);
  });

  it('has no button once the loaded team is empty', async () => {
    const fixture = await render(HostComponent);
    await userEvent.click(button('Onyama'));
    fixture.componentInstance.nodes.set(loaded([]));
    await fixture.whenStable();
    expect(findAll('m-organization button')).toHaveLength(2);
  });

  it('can ask again after a failure', async () => {
    const fixture = await render(HostComponent);
    const host = fixture.componentInstance;
    await userEvent.click(button('Onyama'));
    host.loading.set([]);
    await fixture.whenStable();
    await userEvent.click(button('Onyama'));
    expect(host.events).toEqual(['load Onyama', 'load Onyama']);
  });

  it('scrolls from the middle, and keeps the clicked button in place', async () => {
    const narrow = await render(NarrowComponent);
    const chart = find('m-organization');
    expect(chart.scrollWidth).toBeGreaterThan(250);
    expect(chart.scrollLeft).toBeCloseTo((chart.scrollWidth - 250) / 2, -1);

    await userEvent.click(button('Onyama'));
    const before = middle(button('Onyama'));
    const team = [6, 7, 8].map((key) => ({ key, name: `Engineer ${key}` }));
    narrow.componentInstance.nodes.set(loaded(team));
    await narrow.whenStable();
    expect(Math.abs(middle(button('Onyama')) - before)).toBeLessThan(2);
  });
});
