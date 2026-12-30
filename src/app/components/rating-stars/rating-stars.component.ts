import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

export type RatingStarsSize = 'xs' | 'sm' | 'md' | 'lg';

const STARS = [1, 2, 3, 4, 5];

// Five stars. Read only by default: filled up to the value (to the tenth), with the average
// and the number of ratings when [showValue] / [count] are given. [editable]: a radio group to
// pick 1 to 5 stars, bound with [(value)]
@Component({
  selector: 'm-rating-stars',
  imports: [DecimalPipe, UiTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (editable()) {
      <span
        class="stars stars-input"
        role="radiogroup"
        [attr.aria-label]="label() || ('ratings.pick' | mTranslate)"
        (mouseleave)="hovered.set(0)"
      >
        @for (star of stars; track star) {
          <button
            type="button"
            role="radio"
            class="star"
            [class.on]="star <= shown()"
            [attr.aria-checked]="value() === star"
            [attr.aria-label]="'ratings.starsCount' | mTranslate: { count: star }"
            [title]="'ratings.levels.' + star | mTranslate"
            [tabindex]="star === (value() || 1) ? 0 : -1"
            [disabled]="disabled()"
            (mouseenter)="hovered.set(star)"
            (click)="value.set(star)"
            (keydown)="onKey($event)"
          >
            <i class="mi mi-star star-empty" aria-hidden="true"></i>
            <i class="mi mi-star-fill star-full" aria-hidden="true"></i>
          </button>
        }
      </span>
    } @else {
      <span
        class="stars"
        role="img"
        [attr.aria-label]="'ratings.outOf' | mTranslate: { value: (value() | number: '1.0-1') }"
      >
        @for (star of stars; track star) {
          <span class="star">
            <i class="mi mi-star star-empty" aria-hidden="true"></i>
            <span class="star-clip" [style.width.%]="fill(star)">
              <i class="mi mi-star-fill star-full" aria-hidden="true"></i>
            </span>
          </span>
        }
      </span>
      @if (showValue()) {
        <strong class="stars-value">{{ value() | number: '1.1-1' }}</strong>
      }
      @if (count() !== null) {
        <span class="stars-count">({{ count() }})</span>
      }
    }
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-rating-stars overrides them */
    :where(:host) {
      --m-stars-size: 14px;
      --m-stars-gap: 6px;
      --m-stars-color: var(--m-amber-400);
      --m-stars-empty-color: var(--m-surface-300);
      --m-stars-font-size: calc(var(--m-stars-size) * 0.85);
      --m-stars-text-color: var(--m-surface-600);
    }

    /* Sizes (sm: above) */
    :where(:host(.size-xs)) {
      --m-stars-size: 11px;
      --m-stars-gap: 4px;
    }

    :where(:host(.size-md)) {
      --m-stars-size: 18px;
    }

    :where(:host(.size-lg)) {
      --m-stars-size: 28px;
    }

    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--m-stars-gap);
      line-height: 1;
      font-size: var(--m-stars-font-size);
      color: var(--m-stars-text-color);
      vertical-align: middle;
    }

    .stars {
      display: inline-flex;
      gap: 1px;
    }

    .star {
      position: relative;
      display: inline-flex;
      width: var(--m-stars-size);
      height: var(--m-stars-size);
      font-size: var(--m-stars-size);
    }

    .star-empty {
      color: var(--m-stars-empty-color);
    }

    .star-clip {
      position: absolute;
      inset: 0 auto 0 0;
      overflow: hidden;
    }

    .star-full {
      color: var(--m-stars-color);
    }

    .stars-value {
      font-weight: 700;
      color: var(--m-stars-text-color);
    }

    // Picking: the empty star shows until it is reached, the full one replaces it
    .stars-input {
      gap: 4px;
    }

    .stars-input .star {
      padding: 0;
      border: 0;
      background: none;
      cursor: pointer;
      transition: transform 0.12s ease;

      &:hover:not(:disabled) {
        transform: scale(1.15);
      }

      &:disabled {
        cursor: default;
        opacity: 0.6;
      }

      &:focus-visible {
        outline: 2px solid var(--m-primary-color);
        outline-offset: 2px;
      }

      .star-full {
        position: absolute;
        inset: 0;
        opacity: 0;
      }

      &.on .star-full {
        opacity: 1;
      }

      &.on .star-empty {
        opacity: 0;
      }
    }
  `,
  host: { '[class]': '"size-" + size()' },
})
export class RatingStarsComponent {
  readonly stars = STARS;

  // 0 to 5; in [editable] the picked stars (0: none yet)
  value = model(0);
  // Shown as "(12)" after the stars; null hides it
  count = input<number | null>(null);
  // The average as "4.5" after the stars
  showValue = input(false, { transform: booleanAttribute });
  size = input<RatingStarsSize>('sm');
  editable = input(false, { transform: booleanAttribute });
  disabled = input(false, { transform: booleanAttribute });
  label = input('');

  // Star under the pointer while picking
  readonly hovered = signal(0);
  readonly shown = computed(() => this.hovered() || this.value());

  // How much of the star is filled, in percent
  fill(star: number): number {
    return Math.max(0, Math.min(1, this.value() - star + 1)) * 100;
  }

  // Arrows move the pick, as in a native radio group
  onKey(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.max(1, Math.min(5, (this.value() || 0) + step));
    this.value.set(next);
    const group = (event.target as HTMLElement).parentElement;
    (group?.children[next - 1] as HTMLElement | undefined)?.focus();
  }
}
