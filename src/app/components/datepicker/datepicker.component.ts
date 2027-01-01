import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { LanguageService } from '../../services/language.service';
import { ButtonComponent } from '../button/button.component';
import { PopoverComponent } from '../popover/popover.component';
import { TimepickerComponent } from '../timepicker/timepicker.component';
import {
  addDays,
  addMonths,
  datePattern,
  dateTimePattern,
  firstDayOf,
  formatDateTime,
  formatDays,
  isoDay,
  isoTime,
  maskDays,
  parseDateTime,
  parseDays,
  parseFormat,
  rangePattern,
  toDay,
} from './dates';

// First of the 12 years shown at once: the decade, and a year on each side
const firstYear = (year: number) => Math.floor(year / 10) * 10 - 1;

// A Date or "2026-12-29", or the first and last ones of a [range], or all the ones of [multiple]
export type DatepickerValue = Date | string | readonly (Date | string)[] | null;

// Date: typed with the mask of the language (29/12/2026 in French), or picked in a calendar.
// The value is a Date at midnight, or "2026-12-29" with dataType="string"; null when empty or not
// complete. With [range], two of them: [first, last]. With [multiple], as many as wanted, in order.
// With [showTime], the Date has its time, or the text is "2026-12-29T14:30".
// Works with [(ngModel)] / forms or [(value)]. Errors of a form: "date" (not a date) and
// "dateRange" (before min, after max, a disabled day, or a range that ends before it starts)
@Component({
  selector: 'm-datepicker',
  imports: [UiTranslatePipe, ButtonComponent, PopoverComponent, TimepickerComponent],
  templateUrl: './datepicker.component.html',
  styleUrls: ['../../shared/base.scss', './datepicker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatepickerComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => DatepickerComponent),
      multi: true,
    },
  ],
  host: {
    '[class.fluid]': 'fluid()',
    '[class.invalid]': 'invalid()',
    '[class.disabled]': 'isDisabled()',
    '[class.range]': 'range()',
    '[class.with-time]': 'withTime()',
    '[class.open]': 'popover().open()',
  },
})
export class DatepickerComponent implements ControlValueAccessor, Validator {
  readonly value = model<DatepickerValue>(null);
  // A first and a last day, instead of one
  readonly range = input(false, { transform: booleanAttribute });
  // Several days, picked in the calendar: they can't be typed. Not with [range]
  readonly multiple = input(false, { transform: booleanAttribute });
  // A time after the date, in 24 hours. Not with [range] nor [multiple]
  readonly showTime = input(false, { transform: booleanAttribute });
  // Minutes added or removed by the arrows of the time
  readonly timeStep = input(5, { transform: numberAttribute });
  // Time of a day that is picked before any time
  readonly defaultTime = input('00:00');
  // What the value is: a Date, or a text like "2026-12-29"
  readonly dataType = input<'date' | 'string'>('date');
  // First and last days to pick. With [showTime], also from and until their time, unless it is midnight
  readonly min = input<Date | string | null>(null);
  readonly max = input<Date | string | null>(null);
  // Days of the week that can't be picked: 0 is Sunday, 6 is Saturday
  readonly disabledDays = input<readonly number[]>([]);
  readonly disabledDates = input<readonly (Date | string)[]>([]);
  // "jj/mm/aaaa" by default
  readonly placeholder = input('');
  // Order and separators of the date, e.g. "yyyy-MM-dd" or "dd.MM.yyyy". The ones of the locale by
  // default
  readonly format = input('');
  // Locale of the dates (e.g. 'en-GB'), the app's language by default
  readonly locale = input('');
  // 0 is Sunday, 1 is Monday. The one of the locale by default
  readonly firstDayOfWeek = input<number | null>(null);
  // Id of the field, for a <label for>
  readonly inputId = input('');
  readonly name = input('');
  readonly ariaLabel = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });

  private readonly language = inject(LanguageService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  protected readonly popover = viewChild.required(PopoverComponent);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private readonly lang = computed(() => this.locale() || this.language.current());
  protected readonly pattern = computed(() => {
    const pattern = parseFormat(this.format()) ?? datePattern(this.lang());
    if (this.withTime()) return dateTimePattern(pattern);
    return this.range() ? rangePattern(pattern) : pattern;
  });
  protected readonly several = computed(() => this.multiple() && !this.range());
  protected readonly withTime = computed(
    () => this.showTime() && !this.range() && !this.multiple(),
  );
  private readonly minDay = computed(() => toDay(this.min()));
  private readonly maxDay = computed(() => toDay(this.max()));
  private readonly disabledIsos = computed(
    () => new Set(this.disabledDates().map((date) => isoDay(toDay(date) ?? new Date(NaN)))),
  );

  // None, one, or the two of a range
  private readonly days = computed((): Date[] => {
    const value = this.value();
    const days = (Array.isArray(value) ? value : [value]).map(toDay).filter((day) => !!day);
    if (this.several()) return days.sort((a, b) => a.getTime() - b.getTime());
    return days.length === (this.range() ? 2 : 1) ? days : [];
  });
  // The day with its time
  private readonly moment = computed((): Date | null => {
    const day = this.days()[0];
    const value = this.value();
    if (!this.withTime() || !day) return null;
    // "2026-12-29" alone is midnight here, not in London
    const isDay = typeof value === 'string' && value.length <= 10;
    return isDay ? day : new Date(value as Date | string);
  });
  // "14:30"
  protected readonly time = computed(() => {
    const moment = this.moment();
    return moment && isoTime(moment);
  });
  // First day of a range, until its last one is picked
  private readonly start = signal<Date | null>(null);
  // Day under the pointer or focused: where the range would end
  protected readonly hovered = signal<Date | null>(null);
  // What is typed while it is not a date to pick
  private readonly draft = signal<string | null>(null);
  protected readonly text = computed(() => {
    const start = this.start();
    // With the separator: the last day comes next
    if (start) return maskDays(`${formatDays([start], this.pattern())}/`, this.pattern());
    const draft = this.draft();
    if (draft !== null) return draft;
    const moment = this.moment();
    if (moment) return formatDateTime(moment, this.pattern());
    if (!this.several()) return formatDays(this.days(), this.pattern());
    return this.days()
      .map((day) => formatDays([day], this.pattern()))
      .join(', ');
  });
  private readonly error = computed(() => {
    const draft = this.draft();
    if (this.withTime()) {
      const moment = draft ? parseDateTime(draft, this.pattern()) : this.moment();
      if (!moment) return draft ? 'date' : null;
      return this.canPickMoment(moment) ? null : 'dateRange';
    }
    const days = draft ? parseDays(draft, this.pattern()) : this.days();
    if (!days) return 'date';
    return this.canPickAll(days) ? null : 'dateRange';
  });
  // "jj/mm/aaaa"
  protected readonly defaultPlaceholder = computed(() => {
    const { parts, separators } = this.pattern();
    return parts
      .map((part, i) => this.language.t(`datepicker.${part}`) + (separators[i] ?? ''))
      .join('');
  });

  // Calendar: the day that the arrows move, in the month shown
  protected readonly view = signal<'days' | 'months' | 'years'>('days');
  protected readonly cursor = signal(toDay(new Date())!);
  protected readonly today = signal(toDay(new Date())!);

  protected readonly canPickToday = computed(() => this.canPick(this.today()));

  protected readonly weekDays = computed(() => {
    const short = new Intl.DateTimeFormat(this.lang(), { weekday: 'short' });
    const long = new Intl.DateTimeFormat(this.lang(), { weekday: 'long' });
    // January 2, 2000 was a Sunday
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(2000, 0, 2 + this.firstDay() + i);
      return { short: short.format(day).replace('.', ''), long: long.format(day) };
    });
  });
  private readonly firstDay = computed(() => this.firstDayOfWeek() ?? firstDayOf(this.lang()));

  protected readonly weeks = computed(() => {
    const cursor = this.cursor();
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = addDays(first, -((first.getDay() - this.firstDay() + 7) % 7));
    const label = new Intl.DateTimeFormat(this.lang(), { dateStyle: 'full' });
    const picked = this.start();
    const [from, to] = picked
      ? [picked, this.hovered() ?? picked]
      : this.several()
        ? []
        : this.days();
    const ends = (picked ? [picked] : this.days()).map((day) => day.getTime());
    // Always 6 weeks: the calendar keeps its height
    return Array.from({ length: 6 }, (_, week) =>
      Array.from({ length: 7 }, (_, i) => {
        const date = addDays(start, week * 7 + i);
        return {
          date,
          label: label.format(date),
          outside: date.getMonth() !== cursor.getMonth(),
          disabled: !this.canPick(date),
          selected: ends.includes(date.getTime()),
          between: !!to && date > from && (picked ? date <= to : date < to),
          today: date.getTime() === this.today().getTime(),
          focusable: date.getTime() === cursor.getTime(),
        };
      }),
    );
  });

  protected readonly monthName = computed(() =>
    new Intl.DateTimeFormat(this.lang(), { month: 'long' }).format(this.cursor()),
  );

  protected readonly months = computed(() => {
    const year = this.cursor().getFullYear();
    const name = new Intl.DateTimeFormat(this.lang(), { month: 'short' });
    return Array.from({ length: 12 }, (_, month) => ({
      value: month,
      label: name.format(new Date(year, month, 1)).replace('.', ''),
      current: month === this.cursor().getMonth(),
      disabled: this.outOfRange(new Date(year, month, 1), new Date(year, month + 1, 0)),
    }));
  });

  protected readonly years = computed(() => {
    const current = this.cursor().getFullYear();
    const start = firstYear(current);
    return Array.from({ length: 12 }, (_, i) => ({
      value: start + i,
      label: String(start + i),
      current: start + i === current,
      disabled: this.outOfRange(new Date(start + i, 0, 1), new Date(start + i, 11, 31)),
    }));
  });

  private onChange: (value: DatepickerValue) => void = () => {};
  protected onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    // Not a [value] binding, which would move the caret to the end at each key
    effect(() => {
      const field = this.field().nativeElement;
      if (field.value !== this.text()) field.value = this.text();
    });
    // [value] changed from outside
    effect(() => {
      if (this.value()) this.draft.set(null);
    });
    effect(() => {
      this.error();
      untracked(() => this.onValidatorChange());
    });
  }

  focus() {
    this.field().nativeElement.focus();
  }

  private outOfRange(first: Date, last: Date): boolean {
    const min = this.minDay();
    const max = this.maxDay();
    return (!!min && last < min) || (!!max && first > max);
  }

  private canPick(day: Date): boolean {
    return (
      !this.outOfRange(day, day) &&
      !this.disabledDays().includes(day.getDay()) &&
      !this.disabledIsos().has(isoDay(day))
    );
  }

  private canPickAll(days: readonly Date[]): boolean {
    return days.every((day) => this.canPick(day)) && !(days[1] < days[0]);
  }

  // Limits of the time on this day, "14:30". Null when any time will do
  private timeLimit(limit: Date | string | null, day: Date | undefined): string | null {
    const limitDay = toDay(limit);
    if (!limit || !limitDay || limitDay.getTime() !== day?.getTime()) return null;
    if (typeof limit === 'string' && limit.length <= 10) return null;
    const time = isoTime(new Date(limit));
    return time === '00:00' ? null : time;
  }

  protected readonly minTime = computed(() => this.timeLimit(this.min(), this.days()[0]));
  protected readonly maxTime = computed(() => this.timeLimit(this.max(), this.days()[0]));

  private canPickMoment(moment: Date): boolean {
    const day = toDay(moment)!;
    const time = isoTime(moment);
    const min = this.timeLimit(this.min(), day);
    const max = this.timeLimit(this.max(), day);
    return this.canPick(day) && (!min || time >= min) && (!max || time <= max);
  }

  // The day at this time, or at the nearest one allowed
  private at(day: Date, time: string): Date {
    const min = this.timeLimit(this.min(), day);
    const max = this.timeLimit(this.max(), day);
    const [hour, minute] = (min && time < min ? min : max && time > max ? max : time).split(':');
    const date = new Date(day.getFullYear(), day.getMonth(), day.getDate(), +hour, +minute);
    return Number.isNaN(date.getTime()) ? day : date;
  }

  // ---- Field

  protected onInput(event: Event) {
    const field = event.target as HTMLInputElement;
    const typed = field.value;
    const right = countDigits(typed.slice(field.selectionStart ?? typed.length));
    this.start.set(null);
    const erasing = (event as InputEvent).inputType === 'deleteContentBackward';
    let text = maskDays(typed, this.pattern());
    // Erasing goes through the separators
    if (erasing) text = text.replace(/\D+$/, '');
    field.value = text;

    // The mask moves the characters: the caret stays before the same digits
    let caret = text.length;
    for (let left = right; left > 0 && caret > 0; caret--) {
      if (/\d/.test(text[caret - 1])) left--;
    }
    if (erasing && right) {
      while (caret > 0 && !/\d/.test(text[caret - 1])) caret--;
    }
    field.setSelectionRange(caret, caret);
    this.read(text);
  }

  private read(text: string, short = false) {
    const pattern = this.pattern();
    if (this.withTime()) {
      const moment = parseDateTime(text, pattern, short);
      const shown = moment ?? parseDateTime(text.split(' ')[0], pattern, true);
      if (shown) this.show(toDay(shown)!);
      if (moment && this.canPickMoment(moment)) this.commit([moment]);
      else this.commit([], moment ? formatDateTime(moment, pattern) : text || null);
      return;
    }
    const days = parseDays(text, pattern, short);
    // The calendar follows the last date typed
    const one = { parts: pattern.parts.slice(0, 3), separators: pattern.separators.slice(0, 2) };
    const shown = days?.at(-1) ?? parseDays(formatFirst(text), one)?.[0];
    if (shown) this.show(shown);
    if (days && this.canPickAll(days)) this.commit(days);
    else this.commit([], days ? formatDays(days, pattern) : text || null);
  }

  protected onBlur() {
    // "1/2/26" is complete enough once left
    const draft = this.draft();
    const parse = this.withTime() ? parseDateTime : parseDays;
    if (draft && parse(draft, this.pattern(), true)) this.read(draft, true);
    this.onTouched();
  }

  protected onFieldKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.openCalendar(true);
    } else if (event.key === 'Tab' || (event.key === 'Enter' && this.popover().open())) {
      if (event.key === 'Enter') event.preventDefault();
      this.popover().hide();
    }
  }

  protected clear() {
    this.start.set(null);
    this.commit([]);
    this.focus();
  }

  // With [showTime], the day has its time
  private commit(days: readonly Date[], draft: string | null = null) {
    // Before the value: the form checks the field as soon as it gets it
    this.draft.set(draft);
    const withTime = this.withTime();
    const moment = this.moment();
    const text = (day: Date) => (withTime ? `${isoDay(day)}T${isoTime(day)}` : isoDay(day));
    if (days.map(text).join() === (moment ? [moment] : this.days()).map(text).join()) {
      this.onValidatorChange();
      return;
    }
    const values = this.dataType() === 'string' ? days.map(text) : [...days];
    const value = !values.length ? null : this.range() || this.several() ? values : values[0];
    this.value.set(value);
    this.onChange(value);
  }

  // ---- Calendar

  protected toggleCalendar() {
    if (this.popover().open()) this.popover().hide();
    else this.openCalendar(true);
  }

  protected openCalendar(focus = false) {
    if (this.isDisabled()) return;
    if (!this.popover().open()) {
      this.today.set(toDay(new Date())!);
      this.view.set('days');
      this.show(this.days()[0] ?? this.closest(this.today()));
      this.popover().show(this.host.nativeElement);
    }
    if (focus) this.focusCursor();
  }

  // Today, or the nearest day of [min, max]
  private closest(day: Date): Date {
    const min = this.minDay();
    const max = this.maxDay();
    return min && day < min ? min : max && day > max ? max : day;
  }

  // Closed before the last day: the range stays as it was
  protected onClosed() {
    this.start.set(null);
    this.hovered.set(null);
  }

  private show(day: Date) {
    this.cursor.set(day);
  }

  protected pick(day: Date) {
    this.show(day);
    if (this.range()) {
      const start = this.start();
      // The first day, also when the second click is before it
      if (!start || day < start) {
        this.start.set(day);
        this.hovered.set(day);
        this.focusCursor();
        return;
      }
      this.commit([start, day]);
    } else if (this.several()) {
      const time = day.getTime();
      const others = this.days().filter((other) => other.getTime() !== time);
      const removed = others.length < this.days().length;
      this.commit(
        removed ? others : [...others, day].sort((a, b) => a.getTime() - b.getTime()),
      );
      this.focusCursor();
      return;
    } else if (this.withTime()) {
      // Open until the time is chosen too
      this.commit([this.at(day, this.time() ?? this.defaultTime())]);
      this.focusCursor();
      return;
    } else {
      this.commit([day]);
    }
    this.popover().hide();
    this.focus();
  }

  // Today, or this minute with [showTime]
  protected pickToday() {
    const today = this.today();
    if (this.withTime()) {
      this.show(today);
      this.commit([this.at(today, isoTime(new Date()))]);
      this.focusCursor();
    } else if (this.several() && this.days().some((day) => day.getTime() === today.getTime())) {
      // Already there: not taken out
      this.show(today);
      this.focusCursor();
    } else {
      this.pick(today);
    }
  }

  protected pickTime(time: string | null) {
    if (time) this.commit([this.at(this.days()[0] ?? this.closest(this.today()), time)]);
  }

  protected done() {
    this.popover().hide();
    this.focus();
  }

  // Arrows of the header: a month, a year or a decade
  protected move(step: 1 | -1) {
    const months = { days: 1, months: 12, years: 120 }[this.view()];
    this.show(addMonths(this.cursor(), step * months));
  }

  protected canMove(step: 1 | -1): boolean {
    const cursor = this.cursor();
    const year = cursor.getFullYear();
    const decade = firstYear(year) + 1;
    const min = this.minDay();
    const max = this.maxDay();
    const [first, last] = {
      days: [new Date(year, cursor.getMonth(), 1), new Date(year, cursor.getMonth() + 1, 0)],
      months: [new Date(year, 0, 1), new Date(year, 11, 31)],
      years: [new Date(decade, 0, 1), new Date(decade + 9, 11, 31)],
    }[this.view()];
    return step < 0 ? !min || first > min : !max || last < max;
  }

  protected pickMonth(month: number) {
    this.show(addMonths(this.cursor(), month - this.cursor().getMonth()));
    this.view.set('days');
    this.focusCursor();
  }

  protected pickYear(year: number) {
    this.show(addMonths(this.cursor(), (year - this.cursor().getFullYear()) * 12));
    this.view.set('months');
    this.focusCursor();
  }

  protected setView(view: 'days' | 'months' | 'years') {
    this.view.set(this.view() === view ? 'days' : view);
    this.focusCursor();
  }

  protected onGridKeydown(event: KeyboardEvent) {
    const cursor = this.cursor();
    const weekDay = (cursor.getDay() - this.firstDay() + 7) % 7;
    const next = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      Home: () => addDays(cursor, -weekDay),
      End: () => addDays(cursor, 6 - weekDay),
      PageUp: () => addMonths(cursor, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(cursor, event.shiftKey ? 12 : 1),
    }[event.key];
    if (!next) return;
    event.preventDefault();
    this.show(this.closest(next()));
    this.focusCursor();
  }

  // Once drawn
  private focusCursor() {
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        this.host.nativeElement
          .querySelector<HTMLElement>('.calendar [data-cursor]')
          ?.focus({ preventScroll: true }),
      ),
    );
  }

  // ---- Forms

  validate(_control: AbstractControl): ValidationErrors | null {
    const error = this.error();
    return error ? { [error]: true } : null;
  }

  writeValue(value: DatepickerValue) {
    this.start.set(null);
    this.draft.set(null);
    this.value.set(value || null);
  }

  registerOnChange(fn: (value: DatepickerValue) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void) {
    this.onValidatorChange = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}

// "29/12/2026 - 05" is "29/12/2026"
function formatFirst(text: string): string {
  return text.split(/\D+/).filter(Boolean).slice(0, 3).join('/');
}

function countDigits(text: string): number {
  return text.replace(/\D/g, '').length;
}
