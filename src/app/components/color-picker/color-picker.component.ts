import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LanguageService } from '../../services/language.service';
import { focusByArrow } from '../../shared/a11y/keyboard';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { PopoverComponent } from '../popover/popover.component';
import { type HsvColor, parseColor, toHexColor } from './colors';

// "#1e90ff", or a color with its name (translation key or plain text)
export type ColorPreset = string | { label: string; value: string };

// Not in the types of TypeScript: only some browsers have it
type EyeDropperWindow = { EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> } };

const START: HsvColor = { h: 0, s: 100, v: 100, a: 1 };
const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));

// Color field working with [(ngModel)] / forms, or alone with [(value)]: the value is "#rrggbb" or
// null, or "#rrggbbaa" for a color that is not opaque, with [alpha].
// Type the color ("#1e90ff", "abc", "rgb(30, 144, 255)") or pick it in the panel that the swatch opens.
// Keyboard on the field: Alt + down opens the panel. There, on the square: left / right change the
// saturation, up / down the brightness, by 10 with Shift; Enter or Escape closes.
@Component({
  selector: 'm-color-picker',
  imports: [UiTranslatePipe, PopoverComponent],
  templateUrl: './color-picker.component.html',
  styleUrls: ['../../shared/base.scss', './color-picker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ColorPickerComponent),
      multi: true,
    },
  ],
  host: {
    '[class.fluid]': 'fluid()',
    '[class.disabled]': 'isDisabled()',
    '[class.invalid]': 'invalid()',
  },
})
export class ColorPickerComponent implements ControlValueAccessor {
  readonly value = model<string | null>(null);
  // Lets the user pick the opacity
  readonly alpha = input(false, { transform: booleanAttribute });
  // Colors offered under the panel: ['#ef4444', { label: 'Brand', value: '#10b981' }]
  readonly presets = input<readonly ColorPreset[]>([]);
  readonly placeholder = input('');
  // Id of the field, for a <label for>
  readonly inputId = input('');
  readonly name = input('');
  readonly ariaLabel = input('');
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });

  private readonly language = inject(LanguageService);
  private readonly document = inject(DOCUMENT);
  protected readonly popover = viewChild.required(PopoverComponent);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly swatch = viewChild.required<ElementRef<HTMLButtonElement>>('swatch');

  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  // What is typed, until it is read on blur or Enter
  private readonly draft = signal<string | null>(null);

  // Color of the panel. Greys have no hue and black has no saturation: the last ones stay, so that
  // the handles don't jump
  protected readonly color = linkedSignal<string | null, HsvColor>({
    source: this.value,
    computation: (value, previous) => {
      const last = previous?.value ?? START;
      const color = parseColor(value);
      if (!color || toHexColor(last) === toHexColor(color)) return last;
      return {
        ...color,
        h: color.s && color.v ? color.h : last.h,
        s: color.v ? color.s : last.s,
      };
    },
  });

  // The value, as it is written in the field; empty when it is no color
  protected readonly hex = computed(() => {
    const color = parseColor(this.value());
    return color ? toHexColor(color, this.alpha()) : '';
  });
  protected readonly text = computed(() => this.draft() ?? this.hex());

  // Backgrounds of the square and of the opacity
  protected readonly hueColor = computed(() => toHexColor({ ...START, h: this.color().h }));
  protected readonly opaqueColor = computed(() => toHexColor(this.color(), false));

  protected readonly hue = computed(() => Math.round(this.color().h));
  protected readonly saturation = computed(() => Math.round(this.color().s));
  protected readonly brightness = computed(() => Math.round(this.color().v));
  protected readonly opacity = computed(() => Math.round(this.color().a * 100));
  protected readonly areaText = computed(() =>
    this.language.t('colorPicker.areaValue', {
      saturation: this.saturation(),
      brightness: this.brightness(),
    }),
  );

  protected readonly swatches = computed(() =>
    this.presets().flatMap((preset) => {
      const { label, value } =
        typeof preset === 'string' ? { label: preset, value: preset } : preset;
      const color = parseColor(value);
      return color ? [{ label, color, hex: toHexColor(color, this.alpha()) }] : [];
    }),
  );
  // The preset that Tab reaches: the last focused one, or the picked one
  private readonly focusedPreset = signal(-1);
  protected readonly tabPreset = computed(() => {
    const swatches = this.swatches();
    const focused = this.focusedPreset();
    if (focused >= 0 && focused < swatches.length) return focused;
    return Math.max(
      0,
      swatches.findIndex(({ hex }) => hex === this.hex()),
    );
  });

  protected readonly hasEyeDropper = !!(this.document.defaultView as EyeDropperWindow | null)
    ?.EyeDropper;

  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};

  // Focuses the field
  focus() {
    this.field().nativeElement.focus();
  }

  close() {
    this.popover().hide();
  }

  private emit(color: HsvColor | null) {
    const value = color && toHexColor(color, this.alpha());
    this.draft.set(null);
    if (color) this.color.set(this.alpha() ? color : { ...color, a: 1 });
    if (value === this.value()) return;
    this.value.set(value);
    this.onChange(value);
  }

  protected change(part: Partial<HsvColor>) {
    this.emit({ ...this.color(), ...part });
  }

  protected numberOf(event: Event) {
    return Number((event.target as HTMLInputElement).value);
  }

  protected clear() {
    this.emit(null);
    this.focus();
  }

  protected toggle() {
    if (this.popover().open()) this.close();
    else this.open();
  }

  private open() {
    if (this.isDisabled() || this.popover().open()) return;
    this.focusedPreset.set(-1);
    this.popover().show(this.host.nativeElement);
  }

  protected onClosed() {
    this.onTouched();
    // The focus was in the panel: back to the button that opens it
    const focused = this.document.activeElement;
    const inPanel = this.host.nativeElement.contains(focused) && focused?.closest('[popover]');
    if (!focused || focused === this.document.body || inPanel) {
      this.swatch().nativeElement.focus({ preventScroll: true });
    }
  }

  /* Field */

  protected onInput(event: Event) {
    this.draft.set((event.target as HTMLInputElement).value);
  }

  // Reads what was typed: a color, or nothing; anything else goes back to the value
  private commit() {
    const draft = this.draft();
    if (draft === null) return;
    if (!draft.trim()) return this.emit(null);
    const color = parseColor(draft);
    if (color) this.emit(color);
    else this.draft.set(null);
  }

  protected onBlur() {
    this.commit();
    if (!this.popover().open()) this.onTouched();
  }

  protected onFieldKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      this.commit();
      this.open();
    } else if (event.key === 'Enter') {
      this.commit();
    }
  }

  /* Panel */

  protected onAreaDown(event: PointerEvent) {
    if (event.button !== 0) return;
    const area = event.currentTarget as HTMLElement;
    area.setPointerCapture(event.pointerId);
    this.pickAt(event, area);
  }

  protected onAreaMove(event: PointerEvent) {
    const area = event.currentTarget as HTMLElement;
    if (area.hasPointerCapture(event.pointerId)) this.pickAt(event, area);
  }

  private pickAt(event: PointerEvent, area: HTMLElement) {
    const { left, top, width, height } = area.getBoundingClientRect();
    this.change({
      s: clamp(((event.clientX - left) / width) * 100, 100),
      v: 100 - clamp(((event.clientY - top) / height) * 100, 100),
    });
  }

  protected onAreaKeydown(event: KeyboardEvent) {
    const step = event.shiftKey ? 10 : 1;
    const s = this.saturation();
    const v = this.brightness();
    const moves: Record<string, Partial<HsvColor> | undefined> = {
      ArrowRight: { s: clamp(s + step, 100) },
      ArrowLeft: { s: clamp(s - step, 100) },
      ArrowUp: { v: clamp(v + step, 100) },
      ArrowDown: { v: clamp(v - step, 100) },
      PageUp: { v: clamp(v + 10, 100) },
      PageDown: { v: clamp(v - 10, 100) },
      Home: { s: 0 },
      End: { s: 100 },
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    this.change(move);
  }

  // Enter closes the panel, and does not send the form around
  protected onEnter(event: Event) {
    event.preventDefault();
    this.close();
  }

  protected onPresetFocus(index: number) {
    this.focusedPreset.set(index);
  }

  protected onPresetKeydown(event: KeyboardEvent) {
    const group = event.currentTarget as HTMLElement;
    focusByArrow(event, [...group.querySelectorAll<HTMLElement>('button')]);
  }

  protected pickPreset(color: HsvColor) {
    this.emit(color);
  }

  // A color anywhere on the screen
  protected async pickOnScreen() {
    const { EyeDropper } = this.document.defaultView as EyeDropperWindow;
    if (!EyeDropper) return;
    try {
      const color = parseColor((await new EyeDropper().open()).sRGBHex);
      if (color && !this.isDisabled()) this.emit({ ...color, a: this.color().a });
    } catch {
      // Left with Escape
    }
  }

  writeValue(value: string | null) {
    this.draft.set(null);
    const color = parseColor(value);
    this.value.set(color && toHexColor(color));
  }

  registerOnChange(fn: (value: string | null) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
    if (disabled) this.close();
  }
}
