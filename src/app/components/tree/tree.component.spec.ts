import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, focused, render } from '../../../testing/render';
import { TreeComponent, type TreeKey, type TreeNode, type TreeNodeMove, type TreeSelectionMode } from './tree.component';
import { moveTreeNode } from './tree-nodes';

const NODES: TreeNode[] = [
  {
    key: 'clothes',
    label: 'Clothes',
    children: [
      { key: 'shirts', label: 'Shirts', children: [{ key: 'white', label: 'White shirt' }] },
      { key: 'hats', label: 'Hats', leaf: true },
    ],
  },
  { key: 'mug', label: 'Mug', leaf: true },
  { key: 'bags', label: 'Bags', children: [] },
];

@Component({
  imports: [TreeComponent],
  template: `
    <m-tree
      ariaLabel="Catalog"
      filter
      [reorderable]="reorderable()"
      [selectionMode]="mode()"
      [canDrop]="canDrop()"
      [(nodes)]="nodes"
      [(selection)]="selection"
      [(expandedKeys)]="expanded"
      (nodeMove)="moves.push($event)"
    />
  `,
})
class HostComponent {
  readonly nodes = signal(NODES);
  readonly mode = signal<TreeSelectionMode>('single');
  readonly reorderable = signal(true);
  readonly canDrop = signal<((node: TreeNode, parent: TreeNode | null) => boolean) | null>(null);
  readonly selection = signal<TreeKey[]>([]);
  readonly expanded = signal<TreeKey[]>([]);
  readonly moves: TreeNodeMove[] = [];
}

const rows = () => findAll('.row').map((row) => `${row.ariaLevel} ${row.innerText.trim()}`);
const row = (text: string) => byText('.row', text);

// Presses a row, then goes to a part of another one: 0 is its top, 1 its bottom
async function drag(from: string, to: string, part: number, release = true) {
  const source = row(from);
  const start = source.getBoundingClientRect();
  const end = row(to).getBoundingClientRect();
  const send = (type: string, x: number, y: number) =>
    source.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        isPrimary: true,
        pointerId: 1,
        clientX: x,
        clientY: y,
      }),
    );
  // A made up pointer can't be captured
  const capture = vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {});
  send('pointerdown', start.left + 40, start.top + 10);
  send('pointermove', start.left + 50, start.top + 20);
  send('pointermove', end.left + 50, end.top + end.height * part);
  await new Promise((resolve) => setTimeout(resolve, 60));
  if (release) send('pointerup', end.left + 50, end.top + end.height * part);
  capture.mockRestore();
}

describe('TreeComponent', () => {
  it('opens, closes and selects with the keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    row('Clothes').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect.poll(focused).toBe('Shirts');
    await userEvent.keyboard('{Enter}');
    expect(host.selection()).toEqual(['shirts']);
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await expect.poll(rows).toEqual(['1 Clothes', '1 Mug', '1 Bags']);
  });

  it('finds the nodes with their parents', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(find('.search input'), 'SHIRT');
    await expect.poll(rows).toEqual(['1 Clothes', '2 Shirts', '3 White shirt']);
    await expect.poll(accessibilityProblems).toEqual([]);
    expect(host.expanded()).toEqual([]);
    await userEvent.click(row('Shirts').querySelector('.toggler')!);
    await expect.poll(rows).toEqual(['1 Clothes', '2 Shirts']);
    await userEvent.click(find('.search input'));
    await userEvent.keyboard('{Escape}');
    await expect.poll(rows).toEqual(['1 Clothes', '1 Mug', '1 Bags']);
    await userEvent.type(find('.search input'), 'zzz');
    await expect.poll(() => findAll('.empty').length).toBe(1);
  });

  it('only ticks the nodes found', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.mode.set('checkbox');
    await userEvent.type(find('.search input'), 'white');
    await expect.poll(() => rows().length).toBe(3);
    await userEvent.click(row('Clothes'));
    await expect.poll(() => [...host.selection()].sort()).toEqual(['shirts', 'white']);
    await userEvent.click(row('Clothes'));
    await expect.poll(() => host.selection()).toEqual([]);
  });

  it('moves a node with the keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    row('Mug').focus();
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await expect.poll(rows).toEqual(['1 Mug', '1 Clothes', '1 Bags']);
    await expect.poll(focused).toBe('Mug');
    // At the top already
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await expect.poll(rows).toEqual(['1 Clothes', '1 Mug', '1 Bags']);
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await expect.poll(rows).toEqual(['1 Clothes', '2 Shirts', '2 Hats', '2 Mug', '1 Bags']);
    await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    await expect.poll(rows).toEqual(['1 Clothes', '2 Shirts', '2 Hats', '1 Mug', '1 Bags']);
    expect(host.moves.map(({ from, to, index }) => [from?.key, to?.key, index])).toEqual([
      [undefined, undefined, 0],
      [undefined, undefined, 1],
      [undefined, 'clothes', 2],
      ['clothes', undefined, 1],
    ]);
  });

  it('moves a node with the pointer', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await drag('Mug', 'Bags', 0.5);
    await expect.poll(rows).toEqual(['1 Clothes', '1 Bags', '2 Mug']);
    await drag('Bags', 'Clothes', 0.1);
    await expect.poll(rows).toEqual(['1 Bags', '2 Mug', '1 Clothes']);
    // A leaf takes nothing inside: after it
    await drag('Clothes', 'Mug', 0.6);
    await expect.poll(rows).toEqual(['1 Bags', '2 Mug', '2 Clothes']);
    expect(host.moves.length).toBe(3);
  });

  it('refuses a node inside itself, and what the app refuses', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.expanded.set(['clothes']);
    await expect.poll(() => rows().length).toBe(5);
    await drag('Clothes', 'Shirts', 0.5);
    expect(host.moves).toEqual([]);
    host.canDrop.set((_, parent) => parent === null);
    await drag('Mug', 'Shirts', 0.5);
    expect(host.moves).toEqual([]);
  });

  it('gives up a drag with Escape', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await drag('Mug', 'Bags', 0.5, false);
    await expect.poll(() => findAll('[data-drop=inside]').length).toBe(1);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => findAll('[data-drop]').length).toBe(0);
    expect(host.moves).toEqual([]);
  });
});

describe('moveTreeNode', () => {
  it('keeps the branches that do not change', () => {
    const moved = moveTreeNode(NODES, 'white', 'bags', 0);
    expect(moved[1]).toBe(NODES[1]);
    expect(moved[2].children?.map(({ key }) => key)).toEqual(['white']);
    expect(moved[0].children?.[0].children).toEqual([]);
    expect(NODES[2].children).toEqual([]);
  });

  it('does nothing for a place that is not possible', () => {
    expect(moveTreeNode(NODES, 'clothes', 'shirts', 0)).toBe(NODES);
    expect(moveTreeNode(NODES, 'nobody', null, 0)).toBe(NODES);
    expect(moveTreeNode(NODES, 'mug', 'nobody', 0)).toBe(NODES);
  });
});
