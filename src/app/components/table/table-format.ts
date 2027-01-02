import type { TableColumn } from './table.component';
import { readField } from './table-query';

// Value under a column: one of these, or what a function makes of the rows
export type TableTotal = 'sum' | 'average' | 'min' | 'max' | 'count' | ((rows: any[]) => unknown);

// Text of the values of a column, null for the types without a format. Slow to create: one per column
export function columnFormatter(
  column: TableColumn,
  locale: string,
): ((value: any) => string) | null {
  switch (column.type) {
    case 'number': {
      const format = new Intl.NumberFormat(locale, column.format);
      return (value) => (Number.isFinite(+value) ? format.format(+value) : '');
    }
    case 'currency': {
      const format = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: column.currency,
      });
      return (value) => (Number.isFinite(+value) ? format.format(+value) : '');
    }
    case 'date': {
      const format = new Intl.DateTimeFormat(locale, column.format ?? { dateStyle: 'medium' });
      return (value) => {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? '' : format.format(date);
      };
    }
    default:
      return null;
  }
}

const hasValue = (value: unknown) => value !== null && value !== undefined && value !== '';

// Total of a column. The rows without a value are left out. Null when there is nothing to add up
export function columnTotal(column: TableColumn, rows: readonly unknown[]): unknown {
  const { total, field, type } = column;
  if (!total) return null;
  if (typeof total === 'function') return total([...rows]);
  const values = rows.map((row) => readField(row, field)).filter(hasValue);
  if (total === 'count') return values.length;
  const numbers = values
    .map((value) => ({
      value,
      number: type === 'date' ? new Date(value as string).getTime() : Number(value),
    }))
    .filter(({ number }) => Number.isFinite(number));
  if (!numbers.length) return null;
  switch (total) {
    case 'min':
      return numbers.reduce((a, b) => (b.number < a.number ? b : a)).value;
    case 'max':
      return numbers.reduce((a, b) => (b.number > a.number ? b : a)).value;
    default: {
      const sum = numbers.reduce((added, { number }) => added + number, 0);
      return total === 'sum' ? sum : sum / numbers.length;
    }
  }
}

// Text of a total. A count is a plain number, even under a column of prices
export function totalText(
  column: TableColumn,
  value: unknown,
  format: ((value: unknown) => string) | null,
  locale: string,
): string {
  if (!hasValue(value)) return '';
  const count = column.total === 'count';
  if (!count && format && (typeof value !== 'string' || column.total === 'min' || column.total === 'max')) {
    return format(value);
  }
  return typeof value === 'number' ? new Intl.NumberFormat(locale).format(value) : String(value);
}
