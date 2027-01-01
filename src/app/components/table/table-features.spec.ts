import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { provideUi } from '../../services/language.service';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { toCsv, toXlsx } from './table-export';
import { type TableColumn, TableComponent } from './table.component';
import type { TableFilters, TableSort } from './table-query';

@Component({
  imports: [TableComponent],
  template: `
    <m-table
      ariaLabel="Sales"
      [config]="columns()"
      [data]="data"
      [groupBy]="groupBy()"
      [groupTotals]="groupTotals()"
      [(collapsedGroups)]="collapsed"
      [(hiddenColumns)]="hidden"
      [(sort)]="sort"
      [(filters)]="filters"
      [paginator]="paginated()"
      [rows]="3"
      [columnChooser]="chooser()"
      [stateKey]="stateKey()"
      [reorderableColumns]="true"
    />
  `,
})
class HostComponent {
  readonly table = viewChild.required(TableComponent);
  readonly columns = signal<TableColumn[]>([
    { field: 'name', title: 'Name', sortable: true },
    { field: 'city', title: 'City' },
    { field: 'price', title: 'Price', type: 'number', sortable: true, total: 'sum' },
    { field: 'day', title: 'Day', type: 'date' },
  ]);
  readonly data = [
    { id: 1, name: 'Shirt', city: 'Tunis', price: 10, day: '2026-12-29T00:00:00' },
    { id: 2, name: 'Mug', city: 'Paris', price: 5.5, day: null },
    { id: 3, name: 'Cap', city: 'Tunis', price: 20, day: null },
    { id: 4, name: '=1+1', city: 'Paris', price: null, day: null },
  ];
  readonly groupBy = signal('');
  readonly groupTotals = signal(false);
  readonly collapsed = signal<readonly unknown[]>([]);
  readonly hidden = signal<readonly string[]>([]);
  readonly sort = signal<TableSort[]>([]);
  readonly filters = signal<TableFilters>({});
  readonly paginated = signal(false);
  readonly chooser = signal(false);
  readonly stateKey = signal('');
}

const lines = () =>
  findAll('tbody tr').map((row) =>
    [...row.querySelectorAll('td')].map((cell) => cell.innerText.trim().replace(/\s+/g, ' ')).join('|'),
  );
const footer = () => findAll('tfoot td').map((cell) => cell.innerText.trim());
const titles = () => findAll('thead th').map((head) => head.innerText.trim());

// The file given to the browser
async function exported(run: () => void): Promise<{ name: string; blob: Blob }> {
  let blob: Blob | undefined;
  let name = '';
  const url = vi.spyOn(URL, 'createObjectURL').mockImplementation((file) => {
    blob = file as Blob;
    return 'blob:test';
  });
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(function (this: HTMLAnchorElement) {
      name = this.download;
    });
  run();
  url.mockRestore();
  click.mockRestore();
  return { name, blob: blob! };
}

describe('TableComponent: groups and totals', () => {
  it('puts the rows of a group together, and closes it', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.groupBy.set('city');
    await expect
      .poll(() => lines().map((line) => line.split('|')[0]))
      .toEqual(['Tunis (2)', 'Shirt', 'Cap', 'Paris (2)', 'Mug', '=1+1']);
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.click(findAll('.group .expand')[0]);
    await expect
      .poll(() => lines().map((line) => line.split('|')[0]))
      .toEqual(['Tunis (2)', 'Paris (2)', 'Mug', '=1+1']);
    expect(host.collapsed()).toEqual(['Tunis']);
  });

  it('repeats the title of a group on the next page', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.groupBy.set('city');
    host.paginated.set(true);
    await expect.poll(() => lines().length).toBe(5);
    await userEvent.click(find('[aria-label="Next page"]'));
    await expect.poll(() => lines().map((line) => line.split('|')[0])).toEqual(['Paris (2)', '=1+1']);
  });

  it('adds up the rows found, and the ones of each group', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(footer()).toEqual(['Total', '', '35.5', '']);
    host.groupBy.set('city');
    host.groupTotals.set(true);
    await expect.poll(lines).toContain('Total Tunis||30|');
    expect(lines()).toContain('Total Paris||5.5|');
    host.filters.set({ name: 'shirt' });
    await expect.poll(footer).toEqual(['Total', '', '10', '']);
  });

  it('has the other totals', async () => {
    const { componentInstance: host } = await render(HostComponent);
    for (const [total, text] of [
      ['average', '11.833'],
      ['min', '5.5'],
      ['max', '20'],
      ['count', '3'],
      [(rows: unknown[]) => `${rows.length} rows`, '4 rows'],
    ] as const) {
      host.columns.set([{ field: 'price', title: 'Price', type: 'number', total }]);
      await expect.poll(footer).toEqual([text]);
    }
  });
});

describe('TableComponent: choice of the columns', () => {
  it('hides and shows a column, but never the last one', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.chooser.set(true);
    await expect.poll(() => findAll('.toolbar button').length).toBe(1);
    await userEvent.click(find('.toolbar button'));
    await userEvent.click(byText('.choice', 'City'));
    await expect.poll(titles).toEqual(['NAME', 'PRICE', 'DAY']);
    expect(host.hidden()).toEqual(['city']);
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.click(byText('.choice', 'City'));
    await expect.poll(titles).toEqual(['NAME', 'CITY', 'PRICE', 'DAY']);
    host.hidden.set(['name', 'city', 'day']);
    await expect.poll(() => findAll('.choice input:disabled').length).toBe(1);
  });

  it('moves a column next to a hidden one', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.hidden.set(['city']);
    await expect.poll(titles).toEqual(['NAME', 'PRICE', 'DAY']);
    findAll('thead th')[0].focus();
    await userEvent.keyboard('{Control>}{ArrowRight}{/Control}');
    await expect.poll(titles).toEqual(['PRICE', 'NAME', 'DAY']);
    host.hidden.set([]);
    await expect.poll(titles).toEqual(['CITY', 'PRICE', 'NAME', 'DAY']);
  });
});

describe('TableComponent: saved state', () => {
  const KEY = 'test-table';
  afterEach(() => localStorage.removeItem(KEY));

  it('finds its state again, and forgets it', async () => {
    TestBed.configureTestingModule({ providers: [provideUi({ lang: 'en' })] });
    // The key must be there from the start
    const open = async () => {
      const fixture = TestBed.createComponent(HostComponent);
      fixture.componentInstance.stateKey.set(KEY);
      await fixture.whenStable();
      return fixture;
    };
    const before = await open();
    before.componentInstance.sort.set([{ field: 'price', direction: 'desc' }]);
    before.componentInstance.hidden.set(['day']);
    await before.whenStable();
    findAll('thead th')[0].focus();
    await userEvent.keyboard('{Control>}{ArrowRight}{/Control}');
    await expect.poll(titles).toEqual(['CITY', 'NAME', 'PRICE']);
    before.destroy();

    const after = await open();
    await expect.poll(titles).toEqual(['CITY', 'NAME', 'PRICE']);
    expect(after.componentInstance.sort()).toEqual([{ field: 'price', direction: 'desc' }]);
    after.componentInstance.table().resetState();
    await expect.poll(titles).toEqual(['NAME', 'CITY', 'PRICE', 'DAY']);
    expect(after.componentInstance.sort()).toEqual([]);
  });

  it('starts without a state that is broken', async () => {
    localStorage.setItem(KEY, '{oops');
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.stateKey.set(KEY);
    await fixture.whenStable();
    expect(titles().length).toBe(4);
  });
});

describe('TableComponent: export', () => {
  it('writes a CSV of the rows found', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.sort.set([{ field: 'price', direction: 'asc' }]);
    host.hidden.set(['city']);
    await expect.poll(titles).toEqual(['NAME', 'PRICE', 'DAY']);
    const { name, blob } = await exported(() => host.table().exportCsv({ separator: ';' }));
    expect(name).toBe('Sales.csv');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect((await blob.text()).replace('\ufeff', '').split('\r\n')).toEqual([
      'Name;Price;Day',
      'Mug;5.5;',
      'Shirt;10;2026-12-29',
      'Cap;20;',
      "'=1+1;;",
    ]);
  });

  it('quotes what needs it', () => {
    expect(toCsv([{ title: 'A' }], [['a,"b"\nc'], [-5], ['-5']])).toBe(
      'A\r\n"a,""b""\nc"\r\n-5\r\n\'-5',
    );
  });

  it('writes an Excel file', async () => {
    const { componentInstance: host } = await render(HostComponent);
    const { name, blob } = await exported(() => host.table().exportExcel({ filename: 'a/b' }));
    expect(name).toBe('a b.xlsx');
    const text = await blob.text();
    expect(text.startsWith('PK')).toBe(true);
    expect(text).toContain('<c r="C2"><v>10</v></c>');
    // December 29, 2026
    expect(text).toContain('<c r="D2" s="2"><v>46385</v></c>');
  });

  it('escapes the texts of an Excel file', () => {
    const text = new TextDecoder().decode(toXlsx([{ title: '<A>' }], [['a & b\u0001']], 'x/y'));
    expect(text).toContain('&lt;A&gt;');
    expect(text).toContain('a &amp; b</t>');
    expect(text).toContain('sheet name="x y"');
  });
});
