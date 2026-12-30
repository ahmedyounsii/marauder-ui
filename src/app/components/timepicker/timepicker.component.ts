import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { InputNumberComponent } from '../input-number/input-number.component';
import { PopoverComponent } from '../popover/popover.component';
import { SelectButtonComponent, type SelectButtonOption } from '../selectbutton/selectbutton.component';

// "HH:mm", 24 hours, whatever is shown: what forms and [(value)] get
export type TimeValue = string | null;
export type HourFormat = '12' | '24';

const DAY = 24 * 60;
const pad = (n: number) => String(n).padStart(2, '0');

// "09:05" from 545 minutes
export function toTimeValue(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

// Minutes since midnight of "14:30", "1430", "9", "9h05", "2:30 pm", "2pm"; null when it is no time
export function parseTime(text: string | null | undefined): number | null {
  if (!text) return null;
  const clean = text.trim().toLowerCase().replace(/\s+/g, '').replace('h', ':');
  const match = /^(\d{1,2})(?::?(\d{2}))?(a|p|am|pm)?$/.exec(clean) ?? /^(\d{1,2}):(\d{1,2})(a|p|am|pm)?$/.exec(clean);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  const period = match[3];
  if (minutes > 59) return null;
  if (period) {
    if (hours < 1 || hours > 12) return null;
    hours = (hours % 12) + (period.startsWith('p') ? 12 : 0);
  }
  if (hours > 23) return null;
  return hours * 60 + minutes;
}

// Time field working with [(ngModel)] / forms, or alone with [(value)]: the value is "HH:mm" or null.
// Type the time ("14:30", "1430", "2:30 pm") or set the hours and the minutes in the panel that the button opens.
// Keyboard on the field: up / down step it by [step] minutes, Alt + down opens the panel.
// In the panel: Tab goes from the hours to the minutes (AM / PM is before them), up / down step them, or type
// them; Enter or Escape closes.
@Component({
  selector: 'm-timepicker',
  imports: [FormsModule, UiTranslatePipe, InputNumberComponent, PopoverComponent, SelectButtonComponent],
  templateUrl: './timepicker.component.html',
  styleUrls: ['../../shared/base.scss', './timepicker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TimepickerComponent),
      multi: true,
    },
  ],
  host: {
    '[class.fluid]': 'fluid()',
    '[class.disabled]': 'isDisabled()',
    '[class.invalid]': 'invalid()',
  },
})
export class TimepickerComponent implements ControlValueAccessor {
  readonly value = model<TimeValue>(null);
  // '12': "2:30 PM" with AM / PM on top of the panel; '24': "14:30"
  readonly hourFormat = input<HourFormat>('24');
  // Minutes added or removed by the arrows
  readonly step = input(5, { transform: numberAttribute });
  // Earliest and latest times, "HH:mm"
  readonly min = input<TimeValue>(null);
  readonly max = input<TimeValue>(null);
  readonly placeholder = input('');
  readonly inputId = input('');
  readonly ariaLabel = input('');
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });

  private readonly language = inject(LanguageService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly popover = viewChild.required(PopoverComponent);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  // What is typed, until it is read on blur or Enter
  private readonly draft = signal<string | null>(null);

  private readonly minutes = computed(() => parseTime(this.value()));
  private readonly minMinutes = computed(() => parseTime(this.min()) ?? 0);
  private readonly maxMinutes = computed(() => parseTime(this.max()) ?? DAY - 1);
  protected readonly twelve = computed(() => this.hourFormat() === '12');

  private readonly formatter = computed(
    () =>
      new Intl.DateTimeFormat(this.language.current(), {
        hour: 'numeric',
        minute: '2-digit',
        hourCycle: this.twelve() ? 'h12' : 'h23',
        timeZone: 'UTC',
      }),
  );

  protected readonly text = computed(() => {
    const draft = this.draft();
    if (draft !== null) return draft;
    const minutes = this.minutes();
    return minutes === null ? '' : this.format(minutes);
  });

  protected readonly defaultPlaceholder = computed(
    () =>
      `${this.language.t('timepicker.hour')}:${this.language.t('timepicker.minute')}` +
      (this.twelve() ? ' AM' : ''),
  );

  protected readonly periods = computed<SelectButtonOption<'am' | 'pm'>[]>(() => {
    const parts = (hour: number) =>
      this.formatter()
        .formatToParts(new Date(Date.UTC(2000, 0, 1, hour)))
        .find((part) => part.type === 'dayPeriod')?.value ?? (hour < 12 ? 'AM' : 'PM');
    return [
      { value: 'am', label: parts(9), disabled: this.periodDisabled('am') },
      { value: 'pm', label: parts(15), disabled: this.periodDisabled('pm') },
    ];
  });

  // Parts of the value
  protected readonly hour24 = computed(() => {
    const minutes = this.minutes();
    return minutes === null ? null : Math.floor(minutes / 60);
  });
  // As shown in the panel: 1 to 12 with AM / PM
  protected readonly hour = computed(() => {
    const hour = this.hour24();
    return hour === null || !this.twelve() ? hour : hour % 12 || 12;
  });
  protected readonly minute = computed(() => {
    const minutes = this.minutes();
    return minutes === null ? null : minutes % 60;
  });
  protected readonly period = computed(() => {
    const hour = this.hour24();
    return hour === null ? null : hour < 12 ? 'am' : 'pm';
  });

  // Limits of the parts, so that the arrows stay between [min] and [max]
  protected readonly hourLimits = computed(() =>
    this.twelve()
      ? { min: 1, max: 12 }
      : { min: Math.floor(this.minMinutes() / 60), max: Math.floor(this.maxMinutes() / 60) },
  );
  protected readonly minuteLimits = computed(() => {
    const hour = this.hour24() ?? Math.floor(this.minMinutes() / 60);
    return {
      min: Math.max(0, this.minMinutes() - hour * 60),
      max: Math.min(59, this.maxMinutes() - hour * 60),
    };
  });
  // A key is changing the text of a part, as opposed to its arrows
  protected typing = false;

  private onChange: (value: TimeValue) => void = () => {};
  private onTouched: () => void = () => {};

  protected format(minutes: number) {
    return this.formatter().format(new Date(Date.UTC(2000, 0, 1, 0, minutes)));
  }

  // Hour of the panel in 24 hours, with the period of the value
  private toHour24(hour: number) {
    if (!this.twelve()) return hour;
    return (hour % 12) + (this.period() === 'pm' ? 12 : 0);
  }

  protected hourDisabled(hour: number) {
    const h = this.toHour24(hour);
    return h * 60 + 59 < this.minMinutes() || h * 60 > this.maxMinutes();
  }

  protected minuteDisabled(minute: number) {
    const hour = this.hour24() ?? Math.floor(this.minMinutes() / 60);
    const minutes = hour * 60 + minute;
    return minutes < this.minMinutes() || minutes > this.maxMinutes();
  }

  protected periodDisabled(period: 'am' | 'pm') {
    return period === 'am' ? this.minMinutes() >= 12 * 60 : this.maxMinutes() < 12 * 60;
  }

  private clamp(minutes: number) {
    return Math.min(this.maxMinutes(), Math.max(this.minMinutes(), minutes));
  }

  private emit(minutes: number | null) {
    const value = minutes === null ? null : toTimeValue(this.clamp(minutes));
    this.draft.set(null);
    if (value === this.value()) return;
    this.value.set(value);
    this.onChange(value);
  }

  // Not a time between [min] and [max]: the value stays, and the part goes back to it, unless
  // it is being typed ("1" before "12")
  protected pickHour(hour: number | null, part: InputNumberComponent) {
    if (hour === null || this.hourDisabled(hour)) {
      if (!this.typing) part.writeValue(this.hour());
      return;
    }
    this.emit(this.toHour24(hour) * 60 + (this.minute() ?? 0));
  }

  protected pickMinute(minute: number | null, part: InputNumberComponent) {
    if (minute === null || this.minuteDisabled(minute)) {
      if (!this.typing) part.writeValue(this.minute());
      return;
    }
    const hour = this.hour24() ?? Math.floor(this.minMinutes() / 60);
    this.emit(hour * 60 + minute);
  }

  protected pickPeriod(period: string | null) {
    const hour = this.hour24() ?? 9;
    const hour24 = (hour % 12) + (period === 'pm' ? 12 : 0);
    this.emit(hour24 * 60 + (this.minute() ?? 0));
  }

  protected now() {
    const date = new Date();
    this.emit(date.getHours() * 60 + date.getMinutes());
    this.close();
  }

  protected clear() {
    this.emit(null);
    this.field().nativeElement.focus();
  }

  protected toggleList() {
    if (this.isDisabled()) return;
    if (this.popover().open()) this.close();
    else this.openList();
  }

  private openList() {
    if (this.isDisabled() || this.popover().open()) return;
    this.popover().show(this.host.nativeElement);
    // The hours receive the focus
    afterNextRender(
      () => {
        this.host.nativeElement.querySelector<HTMLElement>('.time-panel input')?.focus();
      },
      { injector: this.injector },
    );
  }

  close() {
    this.popover().hide();
  }

  protected onClosed() {
    this.onTouched();
    const focused = this.host.nativeElement.ownerDocument.activeElement;
    if (!focused || focused === focused.ownerDocument.body || this.host.nativeElement.contains(focused)) {
      this.field().nativeElement.focus({ preventScroll: true });
    }
  }

  protected onInput(event: Event) {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  // Reads what was typed: a time, or nothing; anything else goes back to the value
  private commit() {
    const draft = this.draft();
    if (draft === null) return;
    if (!draft.trim()) return this.emit(null);
    const minutes = parseTime(draft);
    if (minutes === null) this.draft.set(null);
    else this.emit(minutes);
  }

  protected onBlur() {
    this.commit();
    if (!this.popover().open()) this.onTouched();
  }

  protected onFieldKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      this.openList();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.commit();
      const step = Math.max(1, this.step()) * (event.key === 'ArrowUp' ? 1 : -1);
      const current = this.minutes() ?? this.minMinutes();
      this.emit((((current + step) % DAY) + DAY) % DAY);
    } else if (event.key === 'Enter') {
      this.commit();
    }
  }

  // Enter closes the panel, and does not send the form around
  protected onPartEnter(event: Event) {
    event.preventDefault();
    this.close();
  }

  // Typing replaces the number. Next frame: a click would drop the selection
  protected selectPart(event: Event) {
    const part = event.target as HTMLInputElement;
    requestAnimationFrame(() => part.select());
  }

  writeValue(value: TimeValue) {
    this.draft.set(null);
    const minutes = parseTime(value);
    this.value.set(minutes === null ? null : toTimeValue(minutes));
  }

  registerOnChange(fn: (value: TimeValue) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
    if (disabled && this.popover().open()) this.close();
  }
}
