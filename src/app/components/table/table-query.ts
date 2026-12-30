import { searchable } from '../../shared/text/searchable';
import type { TableColumn } from './table.component';

export type TableSort = { field: string; direction: 'asc' | 'desc' };

// What a column is filtered by. It follows its type:
// - text: a part of the text
// - number, currency: { min, max }, both included
// - date: { from, to }, days like "2026-12-29", both included
// - boolean: true or false
// - tag: the values to keep
export type TableFilter =
  | string
  | boolean
  | readonly string[]
  | { min?: number | null; max?: number | null }
  | { from?: string | null; to?: string | null };

// By field. JSON values only, to send them to a server or keep them in the url
export type TableFilters = Record<string, TableFilter>;

// What to ask the server for
export type TableQuery = {
  first: number;
  rows: number;
  sort: TableSort[];
  filters: TableFilters;
};

export const readField = (row: unknown, path: string): unknown =>
  path.split('.').reduce<any>((value, key) => value?.[key], row);

const isEmpty = (value: unknown) =>
  value === null ||
  value === undefined ||
  value === '' ||
  (Array.isArray(value) && !value.length) ||
  Number.isNaN(value);

// Day of a date as the table shows it, in the time zone of the browser: "2026-12-29"
const dayOf = (value: unknown): string => {
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return '';
  const two = (part: number) => String(part).padStart(2, '0');
  const year = String(date.getFullYear()).padStart(4, '0');
  return `${year}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
};

// Texts of the tags, in the user's language
export const tagLabels = (
  value: unknown,
  column: TableColumn,
  translate: (key: string) => string,
): string[] =>
  (Array.isArray(value) ? value : [value]).map((item) =>
    translate((column.type === 'tag' && column.tags?.[String(item)]?.label) || String(item)),
  );

// A filter that lets everything through
export const isFilterEmpty = (filter: TableFilter | null | undefined): boolean => {
  if (filter === null || filter === undefined) return true;
  if (typeof filter === 'boolean') return false;
  if (typeof filter === 'string') return !filter.trim();
  return Array.isArray(filter) ? !filter.length : Object.values(filter).every(isEmpty);
};

// Test of the rows for the filter of a column
export function filterTest(column: TableColumn, filter: TableFilter): (row: unknown) => boolean {
  const { field, type } = column;
  switch (type) {
    case 'number':
    case 'currency': {
      const { min, max } = filter as { min?: number | null; max?: number | null };
      return (row) => {
        const value = readField(row, field);
        return (
          !isEmpty(value) &&
          (isEmpty(min) || Number(value) >= min!) &&
          (isEmpty(max) || Number(value) <= max!)
        );
      };
    }
    case 'date': {
      const { from, to } = filter as { from?: string | null; to?: string | null };
      return (row) => {
        const value = readField(row, field);
        const day = isEmpty(value) ? '' : dayOf(value);
        return !!day && (!from || day >= from) && (!to || day <= to);
      };
    }
    case 'boolean':
      return (row) => !!readField(row, field) === filter;
    case 'tag': {
      const kept = new Set((filter as readonly string[]).map(String));
      return (row) => {
        const value = readField(row, field);
        return (Array.isArray(value) ? value : [value]).some((item) => kept.has(String(item)));
      };
    }
    default: {
      const part = searchable(String(filter).trim());
      return (row) => searchable(String(readField(row, field) ?? '')).includes(part);
    }
  }
}

// What a column is sorted by. Undefined: nothing, it goes last
function sortKey(
  row: unknown,
  column: TableColumn,
  translate: (key: string) => string,
): string | number | undefined {
  const value = readField(row, column.field);
  if (isEmpty(value)) return undefined;
  switch (column.type) {
    case 'number':
    case 'currency': {
      const number = Number(value);
      return Number.isNaN(number) ? undefined : number;
    }
    case 'date': {
      const time = new Date(value as string).getTime();
      return Number.isNaN(time) ? undefined : time;
    }
    case 'boolean':
      return value ? 1 : 0;
    case 'tag':
      return tagLabels(value, column, translate).join(' ');
    default:
      return typeof value === 'number' ? value : String(value);
  }
}

// The rows in the asked order, in a new array. The ones without a value stay at the end in both
// directions, and equal ones keep their order
export function sortRows<T extends { row: unknown }>(
  items: readonly T[],
  sort: readonly TableSort[],
  columns: readonly TableColumn[],
  locale: string,
  translate: (key: string) => string,
): T[] {
  const collator = new Intl.Collator(locale, { numeric: true });
  const levels = sort.flatMap(({ field, direction }) => {
    const column = columns.find((other) => other.field === field);
    if (!column) return [];
    const { compare } = column;
    return [
      {
        sign: direction === 'desc' ? -1 : 1,
        compare,
        // Read once per row, not at each comparison
        keys: items.map(({ row }) =>
          compare ? readField(row, field) : sortKey(row, column, translate),
        ),
      },
    ];
  });
  if (!levels.length) return [...items];

  const order = items.map((_, i) => i);
  order.sort((i, j) => {
    for (const { sign, compare, keys } of levels) {
      const a = keys[i];
      const b = keys[j];
      if (isEmpty(a) || isEmpty(b)) {
        if (isEmpty(a) && isEmpty(b)) continue;
        return isEmpty(a) ? 1 : -1;
      }
      const result = compare
        ? compare(a, b)
        : typeof a === 'number' && typeof b === 'number'
          ? a - b
          : collator.compare(String(a), String(b));
      if (result) return result * sign;
    }
    return i - j;
  });
  return order.map((i) => items[i]);
}
