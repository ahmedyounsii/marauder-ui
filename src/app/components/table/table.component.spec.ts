import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import {
  accessibilityProblems,
  byText,
  find,
  findAll,
  focused,
  render,
} from '../../../testing/render';
import type { TableFilters, TableQuery, TableSort } from './table-query';
import { TableComponent, type TableColumn, type TableRowReorder } from './table.component';

type Product = { id: number; name: string; price: number | null; status: string };

const PRODUCTS: Product[] = [
  { id: 1, name: 'Shirt', price: 20, status: 'sold' },
  { id: 2, name: 'Mug', price: 8, status: 'new' },
  { id: 3, name: 'Bag', price: null, status: 'new' },
  { id: 4, name: 'Cap', price: 12, status: 'sold' },
];

@Component({
  imports: [TableComponent],
  template: `
    <m-table
      ariaLabel="Products"
      locale="en"
      [config]="config()"
      [data]="data()"
      [paginator]="paginator()"
      [rows]="2"
      [totalRecords]="totalRecords()"
      [selectionMode]="selectionMode()"
      [reorderableRows]="reorderableRows()"
      [virtualScroll]="virtualScroll()"
      [search]="search()"
      [(first)]="first"
      [(sort)]="sort"
      [(filters)]="filters"
      [(selection)]="selection"
      (query)="queries.push($event)"
      (rowReorder)="reordered = $event"
    />
  `,
})
class HostComponent {
  readonly config = signal<TableColumn[]>([
    { field: 'name', title: 'Name', sortable: true, filterable: true },
    { field: 'price', title: 'Price', type: 'number', sortable: true, filterable: true },
    { field: 'status', title: 'Status', type: 'tag', filterable: true },
  ]);
  readonly data = signal<Product[]>(PRODUCTS);
  readonly paginator = signal(false);
  readonly totalRecords = signal<number | null>(null);
  readonly selectionMode = signal<'multiple' | null>(null);
  readonly reorderableRows = signal(false);
  readonly virtualScroll = signal(false);
  readonly search = signal('');
  readonly first = signal(0);
  readonly sort = signal<TableSort[]>([]);
  readonly filters = signal<TableFilters>({});
  readonly selection = signal<Product[]>([]);
  readonly queries: TableQuery[] = [];
  reordered?: TableRowReorder;
}

const rows = () => findAll('m-table tbody tr:not(.gap)');
const names = () =>
  findAll('m-table tbody tr:not(.gap) td:not(.tool):nth-last-child(3)').map((cell) =>
    cell.innerText.trim(),
  );
const title = (text: string) => byText('.sort', text.toUpperCase());

describe('TableComponent', () => {
  it('sorts up, down, then no more', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(title('Price'));
    await expect.poll(names).toEqual(['Mug', 'Cap', 'Shirt', 'Bag']);
    expect(title('Price').closest('th')!.getAttribute('aria-sort')).toBe('ascending');
    await userEvent.click(title('Price'));
    await expect.poll(names).toEqual(['Shirt', 'Cap', 'Mug', 'Bag']);
    await userEvent.click(title('Price'));
    await expect.poll(names).toEqual(['Shirt', 'Mug', 'Bag', 'Cap']);
    expect(host.sort()).toEqual([]);
  });

  it('sorts by several columns with Shift', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(title('Price'));
    await userEvent.keyboard('{Shift>}');
    await userEvent.click(title('Name'));
    await userEvent.keyboard('{/Shift}');
    expect(host.sort().map(({ field }) => field)).toEqual(['price', 'name']);
  });

  it('filters from its header', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(findAll('.filter')[0]);
    await expect.poll(() => document.activeElement?.tagName).toBe('INPUT');
    await userEvent.keyboard('SHI');
    await expect.poll(names).toEqual(['Shirt']);
    expect(host.filters()).toEqual({ name: 'SHI' });
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.click(byText('m-table-filter button', 'Clear the filter'));
    await expect.poll(() => names().length).toBe(4);
    expect(host.filters()).toEqual({});
  });

  it('filters several columns together, and searches in all of them', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.filters.set({ status: ['new', 'sold'], price: { min: 10 } });
    await expect.poll(names).toEqual(['Shirt', 'Cap']);
    host.search.set('sold cap');
    await expect.poll(names).toEqual(['Cap']);
    host.search.set('nothing');
    await expect.poll(() => findAll('td.empty').length).toBe(1);
  });

  it('goes back to the first page when the rows change', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.paginator.set(true);
    host.first.set(2);
    await expect.poll(names).toEqual(['Bag', 'Cap']);
    host.search.set('new');
    await expect.poll(names).toEqual(['Mug', 'Bag']);
    expect(host.first()).toBe(0);
  });

  it('leaves the sort and the filters to the server', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.paginator.set(true);
    host.totalRecords.set(40);
    host.data.set(PRODUCTS.slice(0, 2));
    await expect.poll(names).toEqual(['Shirt', 'Mug']);
    await userEvent.click(title('Name'));
    expect(names()).toEqual(['Shirt', 'Mug']);
    expect(host.queries).toEqual([
      { first: 0, rows: 2, sort: [{ field: 'name', direction: 'asc' }], filters: {} },
    ]);
    await userEvent.click(findAll('.filter')[0]);
    await expect.poll(() => document.activeElement?.tagName).toBe('INPUT');
    await userEvent.keyboard('mug');
    // Once, after the last letter
    await expect.poll(() => host.queries.length).toBe(2);
    expect(host.queries[1].filters).toEqual({ name: 'mug' });
  });

  it('selects all the rows found, and keeps the others', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.selectionMode.set('multiple');
    host.selection.set([PRODUCTS[0]]);
    host.filters.set({ status: ['new'] });
    await expect.poll(names).toEqual(['Mug', 'Bag']);
    find('thead m-checkbox input').click();
    expect(host.selection().map(({ id }) => id)).toEqual([1, 2, 3]);
    await expect.poll(() => findAll('tbody tr.selected').length).toBe(2);
    find('thead m-checkbox input').click();
    expect(host.selection().map(({ id }) => id)).toEqual([1]);
  });

  it('moves the rows with the arrows, but not while sorted', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.reorderableRows.set(true);
    await expect.poll(() => findAll('.handle').length).toBe(4);
    findAll('.handle')[0].focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(names).toEqual(['Mug', 'Shirt', 'Bag', 'Cap']);
    expect(host.reordered).toMatchObject({ dragIndex: 0, dropIndex: 1 });
    await userEvent.click(title('Name'));
    await expect.poll(() => find<HTMLButtonElement>('.handle').disabled).toBe(true);
  });

  it('only draws the visible rows with virtualScroll', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.data.set(
      Array.from({ length: 10_000 }, (_, i) => ({ ...PRODUCTS[0], id: i, name: `Item ${i}` })),
    );
    host.virtualScroll.set(true);
    await expect.poll(() => find('m-table table').getAttribute('aria-rowcount')).toBe('10001');
    expect(rows().length).toBeLessThan(40);
    const scroller = find('m-table .scroll');
    scroller.scrollTop = scroller.scrollHeight;
    await expect.poll(() => names().at(-1)).toBe('Item 9999');
    expect(rows().at(-1)!.getAttribute('aria-rowindex')).toBe('10001');
    expect(new Set(rows().map((row) => row.offsetHeight))).toEqual(new Set([48]));
    // Filtered from the bottom: neither a hole nor an old row
    host.search.set('9998');
    await expect.poll(names).toEqual(['Item 9998']);
  });

  it('can be scrolled sideways with the keyboard', async () => {
    const { nativeElement } = await render(HostComponent);
    expect(find('.scroll').tabIndex).toBe(-1);
    nativeElement.style.cssText = 'display:block;width:200px';
    await expect.poll(() => find('.scroll').tabIndex).toBe(0);
    find('.scroll').focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => find('.scroll').scrollLeft).toBeGreaterThan(0);
    expect(focused()).toContain('NAME');
  });
});
