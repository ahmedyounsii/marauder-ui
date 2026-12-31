import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

// The dial goes clockwise from the bottom left to the bottom right, in degrees (0: right, 90: bottom)
const START = 135;
const SWEEP = 270;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// Round dial to pick a number: drag around it, click on it, or use the keyboard (arrows,
// Page up / down for 10 steps, Home / End). Works with [(ngModel)] / forms or [(value)].
// With a negative min, the colored arc starts at 0.
@Component({
  selector: 'm-knob',
  template: `
    <svg
      viewBox="0 0 100 100"
      [attr.width]="size()"
      [attr.height]="size()"
      [style.--m-knob-px]="100 / size()"
      [style.--m-knob-line]="strokeWidth() + 'px'"
      aria-hidden="true"
    >
      <path class="track" [attr.d]="path()" [attr.stroke-width]="strokeWidth()" />
      @for (end of trackEnds(); track $index) {
        <rect class="track-end" [attr.transform]="end" />
      }
      <path
        class="range"
        pathLength="1"
        [attr.d]="path()"
        [attr.stroke-width]="strokeWidth()"
        [attr.stroke-dasharray]="arc().length + ' 2'"
        [attr.stroke-dashoffset]="-arc().start"
      />
      @for (end of rangeEnds(); track $index) {
        <rect class="range-end" [attr.transform]="end" />
      }
      @if (showValue()) {
        <text x="50" y="50" text-anchor="middle" dominant-baseline="central">{{ text() }}</text>
      }
    </svg>
  `,
  styleUrls: ['../../shared/base.scss', './knob.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => KnobComponent),
      multi: true,
    },
  ],
  host: {
    role: 'slider',
    '[class.disabled]': 'isDisabled()',
    '[class.readonly]': 'readonly()',
    '[attr.tabindex]': 'isDisabled() ? -1 : 0',
    '[attr.aria-label]': 'ariaLabel() || null',
    '[attr.aria-valuemin]': 'min()',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuenow]': 'shown()',
    '[attr.aria-valuetext]': 'text()',
    '[attr.aria-disabled]': 'isDisabled() || null',
    '[attr.aria-readonly]': 'readonly() || null',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'dragged = null',
    '(pointercancel)': 'dragged = null',
    '(keydown)': 'onKeydown($event)',
    '(blur)': 'onTouched()',
  },
})
export class KnobComponent implements ControlValueAccessor {
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly value = model(0);
  readonly min = input(0);
  readonly max = input(100);
  readonly step = input(1);
  // Width and height, in px
  readonly size = input(100);
  // Thickness of the arc, in % of the size
  readonly strokeWidth = input(10);
  readonly showValue = input(true, { transform: booleanAttribute });
  // Around the number in the middle, e.g. '%'
  readonly prefix = input('');
  readonly suffix = input('');
  readonly ariaLabel = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  // Shows the value without letting it change
  readonly readonly = input(false, { transform: booleanAttribute });

  // Disabled by the form
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  // Kept on the dial, whatever value is given
  protected readonly shown = computed(() => clamp(this.value(), this.min(), this.max()));
  protected readonly text = computed(() => `${this.prefix()}${this.shown()}${this.suffix()}`);

  protected readonly path = computed(() => {
    const radius = 50 - this.strokeWidth() / 2;
    const point = (degrees: number) => {
      const angle = (degrees * Math.PI) / 180;
      return `${50 + radius * Math.cos(angle)} ${50 + radius * Math.sin(angle)}`;
    };
    return `M ${point(START)} A ${radius} ${radius} 0 1 1 ${point(START + SWEEP)}`;
  });

  // Colored part of the dial, from 0 to 1
  protected readonly arc = computed(() => {
    const origin = this.toShare(clamp(0, this.min(), this.max()));
    const share = this.toShare(this.shown());
    return { start: Math.min(origin, share), length: Math.abs(share - origin) };
  });

  // Rounded ends of the track and of the colored part (none when it is empty)
  protected readonly trackEnds = computed(() => [this.endAt(0), this.endAt(1)]);
  protected readonly rangeEnds = computed(() => {
    const { start, length } = this.arc();
    return length > 0 ? [this.endAt(start), this.endAt(start + length)] : [];
  });

  // Where the pointer is on the dial while dragging (0 to 1)
  protected dragged: number | null = null;

  private onChange: (value: number) => void = () => {};
  protected onTouched: () => void = () => {};

  protected onPointerDown(event: PointerEvent) {
    if (this.isDisabled() || this.readonly() || event.button !== 0) return;
    this.host.nativeElement.setPointerCapture(event.pointerId);
    this.dragged = this.shareAt(event);
    this.pickShare(this.dragged);
  }

  protected onPointerMove(event: PointerEvent) {
    if (this.dragged === null) return;
    const share = this.shareAt(event);
    // Through the gap at the bottom: stays on its end instead of jumping to the other one
    this.dragged = Math.abs(share - this.dragged) > 0.5 ? Math.round(this.dragged) : share;
    this.pickShare(this.dragged);
  }

  protected onKeydown(event: KeyboardEvent) {
    if (this.isDisabled() || this.readonly()) return;
    const step = this.step();
    const value = this.shown();
    const next = {
      ArrowUp: value + step,
      ArrowRight: value + step,
      ArrowDown: value - step,
      ArrowLeft: value - step,
      PageUp: value + step * 10,
      PageDown: value - step * 10,
      Home: this.min(),
      End: this.max(),
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    this.pick(next);
  }

  // Puts a shape drawn around 0,0 on the line of the dial, turned along it
  private endAt(share: number): string {
    const degrees = START + share * SWEEP;
    return `rotate(${degrees} 50 50) translate(${100 - this.strokeWidth() / 2} 50) rotate(90)`;
  }

  private toShare(value: number): number {
    const range = this.max() - this.min();
    return range > 0 ? (value - this.min()) / range : 0;
  }

  // Place of the pointer on the dial, from 0 to 1; the closest end in the gap at the bottom
  private shareAt(event: PointerEvent): number {
    const box = this.host.nativeElement.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const degrees = ((Math.atan2(y, x) * 180) / Math.PI - START + 720) % 360;
    if (degrees <= SWEEP) return degrees / SWEEP;
    return degrees < (SWEEP + 360) / 2 ? 1 : 0;
  }

  private pickShare(share: number) {
    const min = this.min();
    // The ends are always reachable, even when max isn't a whole number of steps away
    if (share === 1) return this.pick(this.max());
    const steps = Math.round((share * (this.max() - min)) / this.step());
    this.pick(min + steps * this.step());
  }

  private pick(value: number) {
    // Without the noise of the decimals: 0.1 + 0.2
    const next = clamp(+value.toFixed(10), this.min(), this.max());
    if (next === this.value()) return;
    this.value.set(next);
    this.onChange(next);
  }

  writeValue(value: number | null) {
    this.value.set(value ?? this.min());
  }

  registerOnChange(fn: (value: number) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}
