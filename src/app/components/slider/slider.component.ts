import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  numberAttribute,
} from '@angular/core';

// Native range input: a thick track filled up to the value, a ring handle in the primary color.
// The arrows, Page Up / Down, Home and End move it, as any native range input.
@Component({
    selector: 'm-slider',
    templateUrl: './slider.component.html',
    styleUrls: ['../../shared/base.scss', './slider.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
      '[style.--m-slider-fill]': 'fill() + "%"',
    }
})
export class SliderComponent {
  readonly value = model(0);
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly step = input(1, { transform: numberAttribute });
  readonly ariaLabel = input('');
  readonly disabled = input(false, { transform: booleanAttribute });

  // Filled part of the track, in percent
  protected readonly fill = computed(() => {
    const range = this.max() - this.min();
    if (range <= 0) return 0;
    return Math.min(100, Math.max(0, ((this.value() - this.min()) / range) * 100));
  });

  onInput(event: Event) {
    this.value.set(+(event.target as HTMLInputElement).value);
  }
}
