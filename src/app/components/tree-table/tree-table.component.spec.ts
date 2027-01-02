import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { type TableColumn, TableCellDirective } from '../table/table.component';
import type { TreeKey, TreeSelectionMode } from '../tree/tree.component';
import { TreeTableComponent, type TreeTableNode } from './tree-table.component';

@Component({
  imports: [TreeTableComponent, TableCellDirective],
  template: `
    <m-tree-table
      ariaLabel="Files"
      locale="en-US"
      [config]="columns"
      [nodes]="nodes"
      [search]="search()"
      [selectionMode]="mode()"
      [(selection)]="selection"
      [(expandedKeys)]="expanded"
      (expand)="opened.push($event.key)"
    >
      <ng-template mTableCell="kind" let-value>[{{ value }}]</ng-template>
    </m-tree-table>
  `,
})
class HostComponent {
  readonly columns: TableColumn[] = [
    { field: 'name', title: 'Name', sortable: true },
    { field: 'size', title: 'Size', type: 'number', sortable: true },
    { field: 'kind', title: 'Kind' },
  ];
  readonly nodes: TreeTableNode[] = [
    {
      key: 'docs',
      data: { name: 'Documents', size: 30, kind: 'folder' },
      children: [
        { key: 'b', data: { name: 'Budget', size: 2000, kind: 'sheet' } },
        { key: 'a', data: { name: 'Agenda', size: 10, kind: 'text' } },
      ],
    },
    { key: 'cloud', data: { name: 'Cloud', size: 5, kind: 'folder' }, leaf: false },
  ];
  readonly search = signal('');
  readonly mode = signal<TreeSelectionMode>('none');
  readonly selection = signal<TreeKey[]>([]);
  readonly expanded = signal<TreeKey[]>([]);
  readonly opened: TreeKey[] = [];
}

const lines = () =>
  findAll('tbody tr').map(
    (row) =>
      `${row.ariaLevel} ${[...row.querySelectorAll('td')].map((td) => td.innerText.trim()).join('|')}`,
  );
const row = (text: string) => byText('tbody tr', text);

describe('TreeTableComponent', () => {
  it('opens the rows, and sorts inside their parent', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(lines()).toEqual(['1 Documents|30|[folder]', '1 Cloud|5|[folder]']);
    await userEvent.click(row('Documents').querySelector('.toggler')!);
    await expect
      .poll(lines)
      .toEqual([
        '1 Documents|30|[folder]',
        '2 Budget|2,000|[sheet]',
        '2 Agenda|10|[text]',
        '1 Cloud|5|[folder]',
      ]);
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.click(byText('.sort', 'SIZE'));
    await expect
      .poll(() => lines().map((line) => line.split('|')[0]))
      .toEqual(['1 Cloud', '1 Documents', '2 Agenda', '2 Budget']);
    expect(host.expanded()).toEqual(['docs']);
  });

  it('moves with the keyboard, and asks for the children to load', async () => {
    const { componentInstance: host } = await render(HostComponent);
    row('Documents').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect.poll(() => document.activeElement).toBe(row('Budget'));
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(() => document.activeElement).toBe(row('Documents'));
    await userEvent.keyboard('{End}');
    await expect.poll(() => document.activeElement).toBe(row('Cloud'));
    await userEvent.keyboard('{Enter}');
    expect(host.opened).toEqual(['docs', 'cloud']);
  });

  it('follows keys pressed faster than it renders', async () => {
    await render(HostComponent);
    const documents = row('Documents');
    documents.focus();
    for (let i = 0; i < 2; i++) {
      documents.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    }
    await expect.poll(() => document.activeElement?.textContent).toContain('Budget');
  });

  it('keeps the rows found with their parents', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.search.set('budg');
    await expect
      .poll(() => lines().map((line) => line.split('|')[0]))
      .toEqual(['1 Documents', '2 Budget']);
    host.search.set('nothing');
    await expect.poll(() => findAll('m-empty').length).toBe(1);
  });

  it('ticks a parent with its children', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.mode.set('checkbox');
    host.expanded.set(['docs']);
    await expect.poll(() => lines().length).toBe(4);
    await userEvent.click(row('Agenda'));
    await expect.poll(() => find('.check').dataset['state']).toBe('partial');
    await userEvent.click(row('Budget'));
    await expect.poll(() => [...host.selection()].sort()).toEqual(['a', 'b', 'docs']);
    await userEvent.click(row('Documents'));
    await expect.poll(() => host.selection()).toEqual([]);
  });
});
