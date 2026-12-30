import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

// numberAttribute that keeps "not set" (undefined) instead of turning it into NaN
const optionalNumber = (value: unknown): number | undefined =>
  value === undefined || value === null || value === '' ? undefined : numberAttribute(value);

// Number field working with [(ngModel)] / forms: the value is a number, or null when empty.
// Shows the plain number while editing, then formats it on blur (fraction digits, grouping,
// prefix / suffix, e.g. a currency) and keeps it within min / max.
// Arrow up / down step it, Page Up / Page Down by ten steps. [showArrows] adds buttons that do too.
@Component({
    selector: 'm-input-number',
    templateUrl: './input-number.component.html',
    styleUrls: ['../../shared/base.scss', './input-number.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
      {
        provide: NG_VALUE_ACCESSOR,
        useExisting: forwardRef(() => InputNumberComponent),
        multi: true,
      },
    ],
    host: {
      '[class.fluid]': 'fluid()',
      '[class.with-arrows]': 'showArrows()',
    }
})
export class InputNumberComponent implements ControlValueAccessor {
  readonly min = input(undefined, { transform: optionalNumber });
  readonly max = input(undefined, { transform: optionalNumber });
  readonly step = input(1, { transform: numberAttribute });
  readonly minFractionDigits = input(undefined, { transform: optionalNumber });
  readonly maxFractionDigits = input(undefined, { transform: optionalNumber });
  // Zeros at the start: 2 shows 9 as "09"
  readonly minIntegerDigits = input(1, { transform: numberAttribute });
  readonly useGrouping = input(true, { transform: booleanAttribute });
  readonly locale = input('en-US');
  readonly prefix = input('');
  readonly suffix = input('');
  readonly placeholder = input('');
  readonly ariaLabel = input('');
  // Id of the input, for a <label for>
  readonly inputId = input<string>();
  // Extra classes of the input
  readonly inputClass = input('');
  // Up and down buttons at the end of the field; hold one to go on
  readonly showArrows = input(false, { transform: booleanAttribute });
  // Stepping past max goes on from min, and the other way round (hours, angles...)
  readonly loop = input(false, { transform: booleanAttribute });
  // Typing cannot go over max: 99 becomes 59 for the minutes. Without it, max applies on blur
  readonly strictMax = input(false, { transform: booleanAttribute });
  readonly autofocus = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });

  private input = viewChild<ElementRef<HTMLInputElement>>('input');
  protected readonly value = signal<number | null>(null);
  private focused = false;
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  // Digits allowed after the point: maxFractionDigits, or the Intl default (3)
  private readonly fractionDigits = computed(
    () => this.maxFractionDigits() ?? Math.max(3, this.minFractionDigits() ?? 0),
  );

  private readonly formatter = computed(
    () =>
      new Intl.NumberFormat(this.locale(), {
        minimumIntegerDigits: this.minIntegerDigits(),
        minimumFractionDigits: Math.min(this.minFractionDigits() ?? 0, this.fractionDigits()),
        maximumFractionDigits: this.fractionDigits(),
        useGrouping: this.useGrouping(),
      }),
  );

  // Read by screen readers: "1 250,00 €"
  protected readonly valueText = computed(() => {
    const value = this.value();
    return value === null ? null : this.format(value);
  });

  protected readonly canStepUp = computed(() => this.canStep(1));
  protected readonly canStepDown = computed(() => this.canStep(-1));
  // Button held down
  private holding?: ReturnType<typeof setTimeout>;

  private onChange: (value: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.holding));
    afterNextRender(() => {
      this.render();
      if (this.autofocus()) this.input()?.nativeElement.focus();
    });
    // Format inputs (digits, affixes...) changed: redraw the shown value
    effect(() => {
      this.formatter();
      this.prefix();
      this.suffix();
      untracked(() => {
        if (!this.focused) this.render();
      });
    });
  }

  private format(value: number): string {
    return `${this.prefix()}${this.formatter().format(value)}${this.suffix()}`;
  }

  // Shown value: formatted when idle, the plain number while editing
  private render() {
    const el = this.input()?.nativeElement;
    if (!el) return;
    const value = this.value();
    if (value === null) el.value = '';
    else el.value = this.focused ? this.plain(value) : this.format(value);
  }

  // "09" stays "09" while editing
  private plain(value: number): string {
    return value < 0 ? String(value) : String(value).padStart(this.minIntegerDigits(), '0');
  }

  private clamp(value: number): number {
    const min = this.min();
    const max = this.max();
    if (min !== undefined && value < min) return min;
    if (max !== undefined && value > max) return max;
    return value;
  }

  private round(value: number): number {
    const factor = 10 ** this.fractionDigits();
    return Math.round(value * factor) / factor;
  }

  private emit(value: number | null) {
    if (value === this.value()) return;
    this.value.set(value);
    this.onChange(value);
  }

  onFocus() {
    this.focused = true;
    this.render();
  }

  // Keeps digits, one point (when decimals are allowed) and a leading minus (when min allows it),
  // cuts the extra decimals, and emits the number as typed
  onInput() {
    const el = this.input()?.nativeElement;
    if (!el) return;
    const min = this.min();
    const digits = this.fractionDigits();
    const allowMinus = min === undefined || min < 0;
    let text = el.value.replace(/,/g, '.').replace(/[^\d.-]/g, '');
    const negative = allowMinus && text.startsWith('-');
    text = text.replace(/-/g, '');
    const [whole, ...rest] = text.split('.');
    const decimals = rest.join('').slice(0, digits);
    text = (negative ? '-' : '') + whole + (rest.length && digits > 0 ? '.' + decimals : '');
    if (this.strictMax()) text = this.cutToMax(text);
    if (text !== el.value) el.value = text;

    const parsed = parseFloat(text);
    this.emit(Number.isNaN(parsed) ? null : parsed);
  }

  // Typed text kept within max, without more zeros at the start than needed ("009" is "09")
  private cutToMax(text: string): string {
    const max = this.max();
    if (max === undefined || max < 0) return text;
    if (parseFloat(text) > max) return this.plain(max);
    const digits = Math.max(this.minIntegerDigits(), String(Math.floor(max)).length);
    return text.replace(new RegExp(`^0+(?=\\d{${digits}})`), '');
  }

  onBlur() {
    this.focused = false;
    const value = this.value();
    if (value !== null) this.emit(this.round(this.clamp(value)));
    this.render();
    this.onTouched();
  }

  private canStep(direction: 1 | -1): boolean {
    if (this.isDisabled()) return false;
    const value = this.value();
    if (value === null || this.loop()) return true;
    const limit = direction === 1 ? this.max() : this.min();
    return limit === undefined || (direction === 1 ? value < limit : value > limit);
  }

  private stepBy(steps: number) {
    const value = this.value();
    const next = (value ?? 0) + steps * this.step();
    const min = this.min();
    const max = this.max();
    let result = this.clamp(next);
    if (this.loop() && value !== null && min !== undefined && max !== undefined) {
      if (next > max) result = min;
      // The last step before max: 55 for the minutes, five by five
      else if (next < min) result = min + Math.floor((max - min) / this.step()) * this.step();
    }
    this.emit(this.round(result));
    this.render();
    // Typing then replaces the number
    if (this.focused) this.input()?.nativeElement.select();
  }

  // Up or down button: one step, then more and more while it is held
  protected hold(event: PointerEvent, direction: 1 | -1) {
    if (event.button !== 0) return;
    // The focus stays where it is: no keyboard opening on phones
    event.preventDefault();
    this.release();
    const repeat = (delay: number) => {
      if (!this.canStep(direction)) return this.release();
      this.stepBy(direction);
      this.holding = setTimeout(() => repeat(75), delay);
    };
    repeat(400);
  }

  protected release() {
    if (this.holding === undefined) return;
    clearTimeout(this.holding);
    this.holding = undefined;
    if (!this.focused) this.onTouched();
  }

  onKeydown(event: KeyboardEvent) {
    const steps: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    if (!(event.key in steps)) return;
    event.preventDefault();
    this.stepBy(steps[event.key]);
  }

  writeValue(value: number | null) {
    this.value.set(value ?? null);
    this.render();
  }

  registerOnChange(fn: (value: number | null) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}
