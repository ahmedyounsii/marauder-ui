import { Component, forwardRef, input, model, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import type { TableSort } from '../table/table-query';
import { TableCellDirective, type TableColumnReorder } from '../table/table.component';
import {
  EditableTableComponent,
  type EditableTableColumn,
  type TableRowSave,
} from './editable-table.component';

// With a value model
@Component({
  selector: 'test-counter',
  template: `<button type="button" [disabled]="disabled()" (click)="value.set((value() ?? 0) + step())">
    {{ ariaLabel() }} {{ value() }}
  </button>`,
})
class CounterComponent {
  readonly value = model<number | null>(0);
  readonly step = input(1);
  readonly ariaLabel = input('');
  readonly disabled = input(false);
}

// With a ControlValueAccessor
@Component({
  selector: 'test-code',
  template: `<input [attr.aria-label]="ariaLabel()" [value]="value()" (input)="change($any($event.target).value)" />`,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CodeComponent), multi: true },
  ],
})
class CodeComponent implements ControlValueAccessor {
  readonly ariaLabel = input('');
  protected readonly value = signal('');
  protected change = (_: string) => {};
  writeValue(value: string | null) {
    this.value.set(value ?? '');
  }
  registerOnChange(change: (value: string) => void) {
    this.change = change;
  }
  registerOnTouched() {}
}

type Product = {
  id: number;
  name: string;
  price: number | null;
  status: string;
  country: string;
  city: string | null;
  owner: { name: string; code: string };
  stock: number;
};

const product = (id: number, name: string, price: number | null, status = 'new'): Product => ({
  id,
  name,
  price,
  status,
  country: 'tn',
  city: 'Tunis',
  owner: { name: 'Sarra', code: 'S1' },
  stock: 5,
});
const PRODUCTS = [product(1, 'Shirt', 20), product(2, 'Mug', 8, 'sold'), product(3, 'Bag', null)];
const CITIES: Record<string, string[]> = { tn: ['Tunis', 'Sfax'], fr: ['Paris', 'Lyon'] };

const COLUMNS: EditableTableColumn[] = [
  { field: 'id', title: 'Id' },
  {
    field: 'name',
    title: 'Name',
    sortable: true,
    editor: { type: 'text', required: true, disabled: { data: 'status', equals: 'sold' } },
  },
  { field: 'price', title: 'Price', type: 'currency', currency: 'EUR', editor: true },
  { field: 'owner.name', title: 'Owner', editor: true },
];

@Component({
  imports: [EditableTableComponent, TableCellDirective],
  template: `
    <button type="button" id="outside">Outside</button>
    <p id="text">Text</p>
    <m-editable-table
      ariaLabel="Products"
      locale="en"
      [config]="config()"
      [(data)]="data"
      [editMode]="editMode()"
      [reorderableColumns]="reorderableColumns()"
      [selectionMode]="selectionMode()"
      [(selection)]="selection"
      [(sort)]="sort"
      (rowSave)="saved.push($event)"
      (rowCancel)="cancelled.push($event)"
      (columnReorder)="reordered = $event"
    >
      <ng-template mTableCell="stock" let-value>{{ value }} left</ng-template>
    </m-editable-table>
  `,
})
class HostComponent {
  readonly config = signal<EditableTableColumn[]>(COLUMNS);
  readonly data = signal<any[]>(PRODUCTS);
  readonly editMode = signal<'cell' | 'row'>('cell');
  readonly reorderableColumns = signal(false);
  readonly selectionMode = signal<'multiple' | null>(null);
  readonly selection = signal<Product[]>([]);
  readonly sort = signal<TableSort[]>([]);
  readonly saved: TableRowSave[] = [];
  readonly cancelled: unknown[] = [];
  reordered?: TableColumnReorder;
}

const cell = (row: number, column: number) =>
  findAll('m-editable-table tbody tr')[row].querySelectorAll<HTMLElement>('td:not(.tool)')[column];
const open = async (row: number, column: number) => {
  await userEvent.click(cell(row, column).querySelector('.display')!);
  await expect.poll(() => cell(row, column).contains(document.activeElement)).toBe(true);
  await expect.poll(() => !!cell(row, column).querySelector('.editor')).toBe(true);
};
// Read by the screen readers, not shown
const hiddenError = () =>
  cell(0, 1).querySelector<HTMLElement>('.error.visually-hidden')?.innerText.trim();
const starred = () =>
  findAll('m-editable-table thead th')
    .filter((header) => header.querySelector('.star'))
    .map((header) => header.querySelector<HTMLElement>('.text')!.textContent!.replace('*', '').trim());
const editors = () => findAll('.editor').length;
const type = async (text: string) => {
  await userEvent.keyboard('{Control>}a{/Control}');
  await userEvent.keyboard(text);
};

describe('EditableTableComponent', () => {
  it('edits a cell, saves with Enter and shows it as its column does', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(cell(0, 0).querySelector('.display')).toBeNull();
    expect(cell(0, 2).innerText).toContain('€20.00');
    await open(0, 2);
    await type('12.5{Enter}');
    await expect.poll(editors).toBe(0);
    expect(cell(0, 2).innerText).toContain('€12.50');
    expect(host.saved).toEqual([
      {
        row: { ...PRODUCTS[0], price: 12.5 },
        previous: PRODUCTS[0],
        changes: { price: 12.5 },
        index: 0,
      },
    ]);
    expect(host.data()[0].price).toBe(12.5);
    // The rows given are left as they are
    expect(PRODUCTS[0].price).toBe(20);
    await expect.poll(() => document.activeElement).toBe(cell(0, 2).querySelector('.display'));
  });

  it('opens with the keyboard, and cancels with Escape', async () => {
    const { componentInstance: host } = await render(HostComponent);
    cell(0, 1).querySelector<HTMLElement>('.display')!.focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => document.activeElement?.tagName).toBe('INPUT');
    await type('Other{Escape}');
    await expect.poll(editors).toBe(0);
    expect(host.data()).toBe(PRODUCTS);
    expect(host.saved).toEqual([]);
    expect(host.cancelled).toEqual([PRODUCTS[0]]);
    await expect.poll(() => document.activeElement).toBe(cell(0, 1).querySelector('.display'));
  });

  it('stays open with the error while it is not valid', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await open(0, 1);
    await type('{Backspace}{Enter}');
    await expect.poll(hiddenError).toBe('This field is required');
    expect(cell(0, 1).contains(document.activeElement)).toBe(true);
    // Nor does another cell open
    await userEvent.click(cell(1, 2).querySelector('.display')!);
    await expect.poll(() => cell(0, 1).contains(document.activeElement)).toBe(true);
    expect(editors()).toBe(1);
    await type('Hat{Enter}');
    await expect.poll(editors).toBe(0);
    expect(host.saved.map(({ changes }) => changes)).toEqual([{ name: 'Hat' }]);
  });

  it('shows the errors other than the required one', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.config.set([
      { field: 'id', title: 'Id' },
      { field: 'name', title: 'Name', editor: { type: 'text', required: true, minLength: 3 } },
    ]);
    await expect.poll(() => findAll('th').length).toBe(2);
    await open(0, 1);
    await type('a{Enter}');
    await expect.poll(() => !!cell(0, 1).querySelector('.error:not(.visually-hidden)')).toBe(true);
    await type('{Backspace}{Enter}');
    await expect.poll(hiddenError).toBe('This field is required');
  });

  it('marks the required columns, and the conditional ones while a row needs them', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(starred()).toEqual(['Name']);
    host.config.set([
      ...COLUMNS.slice(0, 2),
      {
        field: 'city',
        title: 'City',
        editor: { type: 'text', required: { data: 'status', equals: 'sold' } },
      },
    ]);
    await expect.poll(() => findAll('th')[2]?.innerText.trim().toLowerCase()).toBe('city');
    await open(0, 2);
    expect(starred()).toEqual(['Name']);
    await open(1, 2);
    await expect.poll(starred).toEqual(['Name', 'City']);
  });

  it('saves when the cell is left: Tab, a press outside, or another cell', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await open(0, 1);
    await type('One');
    await userEvent.tab();
    await expect.poll(editors).toBe(0);
    expect(host.data()[0].name).toBe('One');
    await open(0, 1);
    await type('Two');
    await userEvent.click(find('#text'));
    await expect.poll(editors).toBe(0);
    expect(host.data()[0].name).toBe('Two');
    await open(0, 1);
    await type('Three');
    await open(2, 2);
    expect(host.data()[0].name).toBe('Three');
    await expect.poll(editors).toBe(1);
    // Nothing typed: nothing sent
    await userEvent.click(find('#outside'));
    await expect.poll(editors).toBe(0);
    expect(host.saved.length).toBe(3);
  });

  it('writes nested values, in the right row of a sorted table, and keeps the selection', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.selectionMode.set('multiple');
    host.selection.set([PRODUCTS[2]]);
    host.sort.set([{ field: 'name', direction: 'asc' }]);
    await expect.poll(() => cell(0, 1).innerText).toContain('Bag');
    await open(0, 3);
    await type('Lina{Enter}');
    await expect.poll(() => host.saved[0]?.index).toBe(2);
    expect(host.data()[2].owner).toEqual({ name: 'Lina', code: 'S1' });
    expect(host.selection()).toEqual([host.data()[2]]);
    expect(host.data()[0]).toBe(PRODUCTS[0]);
  });

  it('does not edit a disabled cell', async () => {
    await render(HostComponent);
    expect(cell(0, 1).querySelector('.display')).not.toBeNull();
    expect(cell(1, 1).querySelector('.display')).toBeNull();
  });

  it('takes components of the app, with a value model or a ControlValueAccessor', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.config.set([
      {
        field: 'stock',
        title: 'Stock',
        editor: {
          type: 'component',
          component: CounterComponent,
          inputs: (_value, row) => ({ step: row['id'] === 1 ? 10 : 1 }),
        },
      },
      {
        field: 'owner.code',
        title: 'Code',
        editor: { type: 'component', component: CodeComponent, required: true },
      },
    ]);
    await expect.poll(() => cell(0, 0).innerText).toContain('5 left');
    await open(0, 0);
    expect(cell(0, 0).innerText).toContain('Stock 5');
    await userEvent.click(byText('test-counter button', 'Stock'));
    await expect.poll(() => cell(0, 0).innerText).toContain('Stock 15');
    await userEvent.click(find('#text'));
    await expect.poll(() => cell(0, 0).innerText).toContain('15 left');

    await open(0, 1);
    expect(find<HTMLInputElement>('test-code input').value).toBe('S1');
    await type('{Backspace}{Enter}');
    await expect.poll(hiddenError).toBe('This field is required');
    await type('Z9{Enter}');
    await expect.poll(() => host.data()[0].owner.code).toBe('Z9');
  });

  it('edits a whole row, with its own buttons', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.editMode.set('row');
    await expect.poll(() => findAll('.edit-row').length).toBe(3);
    expect(findAll('.display').length).toBe(0);
    await userEvent.click(findAll('.edit-row button')[0]);
    await expect.poll(editors).toBe(3);
    await expect.poll(() => cell(0, 1).contains(document.activeElement)).toBe(true);
    await expect.poll(accessibilityProblems).toEqual([]);
    await type('{Backspace}');
    await userEvent.click(cell(0, 3).querySelector('input')!);
    await type('Lina');
    await userEvent.click(find('[aria-label="Save row 1"]'));
    await expect.poll(hiddenError).toBe('This field is required');
    expect(host.saved).toEqual([]);
    await userEvent.click(cell(0, 1).querySelector('input')!);
    await type('Hat{Enter}');
    await expect.poll(editors).toBe(0);
    expect(host.saved.length).toBe(1);
    expect(host.saved[0].changes).toEqual({ name: 'Hat', 'owner.name': 'Lina' });
    await expect
      .poll(() => document.activeElement?.getAttribute('aria-label'))
      .toBe('Edit row 1');
  });

  it('edits several rows at once, and cancels one', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.editMode.set('row');
    await expect.poll(() => findAll('.edit-row').length).toBe(3);
    await userEvent.click(find('[aria-label="Edit row 1"]'));
    await expect.poll(() => cell(0, 1).contains(document.activeElement)).toBe(true);
    await type('Hat');
    await userEvent.click(find('[aria-label="Edit row 3"]'));
    await expect.poll(editors).toBe(6);
    await userEvent.click(find('[aria-label="Cancel the changes of row 3"]'));
    await expect.poll(editors).toBe(3);
    expect(cell(0, 1).querySelector('input')!.value).toBe('Hat');
    await userEvent.click(find('[aria-label="Save row 1"]'));
    await expect.poll(() => host.data()[0].name).toBe('Hat');
  });

  it('empties a list whose options depend on another cell', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.config.set([
      { field: 'country', title: 'Country', editor: { type: 'text' } },
      {
        field: 'city',
        title: 'City',
        editor: { type: 'select', options: (_v, row) => CITIES[row['country'] as string] ?? [] },
      },
    ]);
    host.editMode.set('row');
    await expect.poll(() => findAll('.edit-row').length).toBe(3);
    await userEvent.click(find('[aria-label="Edit row 1"]'));
    await expect.poll(() => cell(0, 0).contains(document.activeElement)).toBe(true);
    expect(cell(0, 1).innerText).toContain('Tunis');
    await type('fr');
    await expect.poll(() => cell(0, 1).innerText).not.toContain('Tunis');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => host.saved[0]?.changes).toEqual({ country: 'fr', city: null });
  });

  it('keeps the column of the buttons out of (columnReorder)', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.editMode.set('row');
    host.reorderableColumns.set(true);
    await expect.poll(() => findAll('th.movable').length).toBe(4);
    findAll('th.movable')[0].focus();
    await userEvent.keyboard('{Control>}{ArrowRight}{/Control}');
    await expect
      .poll(() => host.reordered?.columns.map(({ field }) => field))
      .toEqual(['name', 'id', 'price', 'owner.name']);
  });

  // Each type opens, is accessible, and changes nothing by itself, with and without a value
  const options = ['a', 'b'];
  const TYPES: Record<string, [EditableTableColumn['editor'], unknown]> = {
    text: [{ type: 'text' }, 'x'],
    email: [{ type: 'email' }, 'a@b.co'],
    textarea: [{ type: 'textarea' }, 'x'],
    password: [{ type: 'password' }, 'x'],
    number: [{ type: 'number' }, 3],
    mask: [{ type: 'mask', mask: '99-99' }, '12-34'],
    phone: [{ type: 'phone', country: 'tn' }, '+21620123456'],
    autocomplete: [{ type: 'autocomplete', options }, 'a'],
    select: [{ type: 'select', options }, 'a'],
    multiple: [{ type: 'select', options, multiple: true }, ['a']],
    radio: [{ type: 'radio', options }, 'a'],
    selectbutton: [{ type: 'selectbutton', options }, 'a'],
    country: [{ type: 'country' }, 'tn'],
    currency: [{ type: 'currency' }, 'TND'],
    date: [{ type: 'date' }, '2026-12-31'],
    dateObject: [{ type: 'date' }, new Date(2026, 11, 31)],
    time: [{ type: 'time' }, '14:30'],
    color: [{ type: 'color' }, '#1e90ff'],
    file: [{ type: 'file' }, []],
    checkbox: [{ type: 'checkbox' }, true],
    switch: [{ type: 'switch' }, true],
    slider: [{ type: 'slider' }, 30],
    knob: [{ type: 'knob' }, 30],
    rating: [{ type: 'rating' }, 3],
  };
  for (const [name, [editor, value]] of Object.entries(TYPES)) {
    it(`edits with a field of type ${name}`, async () => {
      const { componentInstance: host } = await render(HostComponent);
      const rows = [
        { id: 1, value },
        { id: 2, value: null },
      ];
      host.config.set([{ field: 'value', title: 'Value', editor }]);
      host.data.set(rows);
      await expect.poll(() => findAll('.display').length).toBe(2);
      for (const row of [0, 1]) {
        await open(row, 0);
        expect(document.activeElement!.matches('.editor')).toBe(false);
        await expect.poll(accessibilityProblems).toEqual([]);
        await userEvent.click(find('#text'));
        await expect.poll(editors).toBe(0);
      }
      expect(host.saved).toEqual([]);
      expect(host.data()).toBe(rows);
    });
  }
});
