import { filterTest, isFilterEmpty, sortRows } from './table-query';
import type { TableColumn } from './table.component';

const sorted = (values: unknown[], column: Partial<TableColumn>, direction: 'asc' | 'desc') =>
  sortRows(
    values.map((v) => ({ row: { v } })),
    [{ field: 'v', direction }],
    [{ field: 'v', title: 'V', ...column } as TableColumn],
    'en',
    (key) => key,
  ).map(({ row }) => (row as { v: unknown }).v);

const kept = (
  values: unknown[],
  type: TableColumn['type'],
  filter: Parameters<typeof filterTest>[1],
) => {
  const test = filterTest({ field: 'v', title: 'V', type } as TableColumn, filter);
  return values.filter((v) => test({ v }));
};

describe('sortRows', () => {
  it('sorts texts by letters, with their numbers', () => {
    expect(sorted(['b10', 'é', 'b2', 'A'], {}, 'asc')).toEqual(['A', 'b2', 'b10', 'é']);
  });

  it('sorts numbers sent as texts', () => {
    expect(sorted(['10', 9, '-1'], { type: 'number' }, 'asc')).toEqual(['-1', 9, '10']);
  });

  it('keeps the empty values last in both directions', () => {
    expect(sorted([null, 2, undefined, 1], { type: 'number' }, 'asc').slice(0, 2)).toEqual([1, 2]);
    expect(sorted([null, 2, undefined, 1], { type: 'number' }, 'desc').slice(0, 2)).toEqual([2, 1]);
  });

  it('sorts dates of any kind', () => {
    const values = ['2026-12-02T00:00:00Z', new Date('2026-12-01T00:00:00Z'), 0];
    expect(sorted(values, { type: 'date' }, 'asc')).toEqual([values[2], values[1], values[0]]);
  });

  it('uses the order given by the column', () => {
    const sizes = ['S', 'M', 'L'];
    const compare = (a: string, b: string) => sizes.indexOf(a) - sizes.indexOf(b);
    expect(sorted(['L', 'S', 'M'], { compare }, 'asc')).toEqual(['S', 'M', 'L']);
    expect(sorted(['L', 'S', 'M'], { compare }, 'desc')).toEqual(['L', 'M', 'S']);
  });
});

describe('filterTest', () => {
  it('finds a part of a text, whatever the capitals and accents', () => {
    expect(kept(['Café crème', 'Thé', null], 'text', 'CREME')).toEqual(['Café crème']);
  });

  it('includes both ends of a range', () => {
    expect(kept([1, 2, 3, 4, null], 'number', { min: 2, max: 3 })).toEqual([2, 3]);
    expect(kept([0, 1, null], 'number', { max: 0 })).toEqual([0]);
  });

  it('compares the days, not the hours', () => {
    const late = new Date(2026, 11, 31, 23, 59);
    expect(kept([late, null, 'not a date'], 'date', { to: '2026-12-31' })).toEqual([late]);
    expect(kept([late], 'date', { from: '2027-01-01' })).toEqual([]);
  });

  it('keeps a row with one of the tags', () => {
    expect(kept(['a', ['b', 'c'], 'd'], 'tag', ['a', 'c'])).toEqual(['a', ['b', 'c']]);
  });

  it('tells no from nothing to filter', () => {
    expect(kept([true, false], 'boolean', false)).toEqual([false]);
    expect(isFilterEmpty(false)).toBe(false);
    expect([null, '', ' ', [], { min: null }].every((filter) => isFilterEmpty(filter))).toBe(true);
    expect(isFilterEmpty({ min: 0 })).toBe(false);
  });
});
