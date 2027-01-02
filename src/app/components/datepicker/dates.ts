// Days, without hours: every Date here is at midnight, local time

// "2026-12-29", "2026-12-29T10:00:00Z", a Date... Null when it is not a date
export function toDay(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  // Read as local: new Date('2026-12-29') would be the day before in America
  const iso = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (iso) return makeDay(+iso[1], +iso[2] - 1, +iso[3]);
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Null for a day that doesn't exist, e.g. February 30
export function makeDay(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month, day);
  return year >= 1000 && date.getMonth() === month && date.getDate() === day ? date : null;
}

// "2026-12-29"
export function isoDay(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// The same day of another month, or its last day: January 31 + 1 month is February 28
export function addMonths(date: Date, months: number): Date {
  const last = new Date(date.getFullYear(), date.getMonth() + months + 1, 0);
  return new Date(last.getFullYear(), last.getMonth(), Math.min(date.getDate(), last.getDate()));
}

export type DatePart = 'day' | 'month' | 'year' | 'hour' | 'minute';
// separators: the text after each part but the last
export type DatePattern = { parts: DatePart[]; separators: string[] };

// How a language writes its dates: day/month/year in French, month/day/year in American English
export function datePattern(locale: string): DatePattern {
  const all = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    calendar: 'gregory',
    numberingSystem: 'latn',
  }).formatToParts(new Date(2000, 0, 1));
  const separator = all.find(({ type }) => type === 'literal')?.value.trim() || '/';
  return {
    parts: all
      .map(({ type }) => type)
      .filter((type): type is DatePart => ['day', 'month', 'year'].includes(type)),
    separators: [separator, separator],
  };
}

// "yyyy-MM-dd": the order and the separators. In numbers only, with 2 digits for the days and
// months and 4 for the years: the date can be typed. Null when a part is missing
export function parseFormat(format: string): DatePattern | null {
  const tokens = [...format.matchAll(/d+|m+|y+/gi)];
  const names: Record<string, DatePart> = { d: 'day', m: 'month', y: 'year' };
  const parts = tokens.map(([token]) => names[token[0].toLowerCase()]);
  if (parts.length !== 3 || new Set(parts).size !== 3) return null;
  const between = (i: number) =>
    format.slice(tokens[i].index + tokens[i][0].length, tokens[i + 1].index);
  // One is needed to read the date back
  return { parts, separators: [between(0) || '/', between(1) || '/'] };
}

const RANGE_SEPARATOR = ' - ';

// Two dates: "29/12/2026 - 05/01/2027"
export function rangePattern({ parts, separators }: DatePattern): DatePattern {
  return {
    parts: [...parts, ...parts],
    separators: [...separators, RANGE_SEPARATOR, ...separators],
  };
}

// A date and its time, in 24 hours: "29/12/2026 14:30"
export function dateTimePattern({ parts, separators }: DatePattern): DatePattern {
  return {
    parts: [...parts, 'hour', 'minute'],
    separators: [...separators, ' ', ':'],
  };
}

const join = (values: string[], separators: string[]) =>
  values.map((value, i) => (i ? separators[i - 1] : '') + value).join('');

// One date, or the two of a range
export function formatDays(days: readonly Date[], { parts, separators }: DatePattern): string {
  const values = days.flatMap((date, i) => {
    const [year, month, day] = isoDay(date).split('-');
    const texts: Partial<Record<DatePart, string>> = { day, month, year };
    return parts.slice(i * 3, i * 3 + 3).map((part) => texts[part] ?? '');
  });
  return join(values, separators);
}

const two = (n: number) => String(n).padStart(2, '0');

// "14:30"
export function isoTime(date: Date): string {
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
}

// A date with its time, for a dateTimePattern
export function formatDateTime(date: Date, pattern: DatePattern): string {
  return `${formatDays([date], pattern)}${pattern.separators[2]}${isoTime(date)}`;
}

// The complete date and time of a text, or null. short: "5/3/26" (midnight) and "5/3/26 9" too
export function parseDateTime(text: string, pattern: DatePattern, short = false): Date | null {
  const values = text.split(/\D+/).filter(Boolean);
  const [hour, minute = short ? '0' : undefined] = values.slice(3);
  const date = { parts: pattern.parts.slice(0, 3), separators: pattern.separators.slice(0, 2) };
  const day = parseDays(values.slice(0, 3).join('/'), date, short)?.[0];
  if (!day || values.length > 5) return null;
  if (hour === undefined) return short ? day : null;
  if (minute === undefined || (!short && (hour.length < 2 || minute.length < 2))) return null;
  if (+hour > 23 || +minute > 59) return null;
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), +hour, +minute);
}

const sizeOf = (part: DatePart) => (part === 'year' ? 4 : 2);

// Mask while typing: "2912" is "29/12", "1/" is "01/", letters and extra digits are left out
export function maskDays(typed: string, { parts, separators }: DatePattern): string {
  const values = [''];
  let pending = false;
  for (const char of typed) {
    const index = values.length - 1;
    const value = values[index];
    const size = sizeOf(parts[index]);
    if (/\d/.test(char)) {
      if (value.length === size) {
        if (index === parts.length - 1) break;
        values.push('');
      }
      values[values.length - 1] += char;
      pending = false;
    } else if (value && index < parts.length - 1 && !pending) {
      if (value.length < size) {
        // "26" is 2026, but "202" is not finished
        if (size === 4 && value.length !== 2) continue;
        values[index] = size === 4 ? `20${value}` : value.padStart(size, '0');
      }
      pending = true;
    }
  }
  return join(values, separators) + (pending ? separators[values.length - 1] : '');
}

// The complete and real dates of a text, or null. short: "5/3/26" too
export function parseDays(text: string, { parts }: DatePattern, short = false): Date[] | null {
  const values = text.split(/\D+/).filter(Boolean);
  if (values.length !== parts.length) return null;
  const days: Date[] = [];
  for (let i = 0; i < parts.length; i += 3) {
    const get = (part: DatePart) => values[i + parts.slice(i, i + 3).indexOf(part)];
    let year = get('year');
    if (short && year.length === 2) year = `20${year}`;
    if (year.length !== 4) return null;
    if (!short && (get('month').length < 2 || get('day').length < 2)) return null;
    const day = makeDay(+year, +get('month') - 1, +get('day'));
    if (!day) return null;
    days.push(day);
  }
  return days;
}

// 0: Sunday, 1: Monday...
export function firstDayOf(locale: string): number {
  try {
    const info = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    return (info.getWeekInfo?.() ?? info.weekInfo)!.firstDay % 7;
  } catch {
    return 1;
  }
}
