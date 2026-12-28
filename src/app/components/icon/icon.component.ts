import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

// soft: tinted · primary: solid · neutral: muted fill · outlined: surface + border
// success/info/warning/danger/help: tinted statuses
export type IconVariant =
  | 'soft'
  | 'primary'
  | 'neutral'
  | 'outlined'
  | 'success'
  | 'info'
  | 'warning'
  | 'danger'
  | 'help';

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

// Every non clickable icon shown inside a square (or round) container of the app (buttons keep their own styles).
// Colors can be tuned per use with --m-icon-tone, --m-icon-color, --m-icon-background and --m-icon-border-color.
@Component({
  selector: 'm-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()', 'aria-hidden': 'true' },
  template: `
    @if (icon()) {
      <i [class]="icon()"></i>
    }
    @if (label() !== '') {
      <span class="icon-label">{{ label() }}</span>
    }
    <ng-content />
  `,
  styles: `
    :host {
      --m-_tone: var(--m-icon-tone, var(--m-primary-500));
      --m-_bg: color-mix(in srgb, var(--m-_tone) 14%, transparent);
      --m-_fg: var(--m-_tone);
      --m-_border: transparent;
      --m-_box: 40px;
      --m-_font-size: 16px;

      position: relative;
      display: inline-grid;
      place-items: center;
      flex-shrink: 0;
      box-sizing: border-box;
      width: var(--m-_box);
      height: var(--m-_box);
      font-size: var(--m-_font-size);
      color: var(--m-icon-color, var(--m-_fg));
      background: var(--m-icon-background, var(--m-_bg));
      border: 1px solid var(--m-icon-border-color, var(--m-_border));
      border-radius: var(--m-icon-radius);
    }

    i {
      font-size: inherit;
    }

    .icon-label {
      font-size: inherit;
      font-weight: 800;
      line-height: 1;
    }

    /* Sizes */
    :host(.icon-xs) {
      --m-_box: 26px;
      --m-_font-size: 14px;
    }
    :host(.icon-sm) {
      --m-_box: 32px;
      --m-_font-size: 16px;
    }
    :host(.icon-lg) {
      --m-_box: 48px;
      --m-_font-size: 26px;
    }
    :host(.icon-xl) {
      --m-_box: 56px;
      --m-_font-size: 30px;
    }
    :host(.icon-xxl) {
      --m-_box: 88px;
      --m-_font-size: 34px;
    }

    :host(.icon-rounded) {
      border-radius: 50%;
    }

    /* Variants */
    :host(.icon-primary) {
      --m-_bg: var(--m-_tone);
      /* Stays light in both schemes, slightly tinted by the tone */
      --m-_fg: color-mix(in srgb, #fff 88%, var(--m-_tone));
    }
    :host(.icon-neutral) {
      --m-_bg: var(--m-surface-100);
      --m-_fg: var(--m-primary-600);
    }
    :host(.icon-outlined) {
      --m-_bg: var(--m-surface-0);
      --m-_border: var(--m-surface-200);
    }
    :host(.icon-success) {
      --m-_tone: var(--m-icon-tone, var(--m-green-500));
    }
    :host(.icon-info) {
      --m-_tone: var(--m-icon-tone, var(--m-blue-500));
    }
    :host(.icon-warning) {
      --m-_tone: var(--m-icon-tone, var(--m-amber-500));
    }
    :host(.icon-danger) {
      --m-_tone: var(--m-icon-tone, var(--m-red-500));
    }
    :host(.icon-help) {
      --m-_tone: var(--m-icon-tone, var(--m-indigo-500));
    }
  `,
})
export class IconComponent {
  // Icon classes, e.g. "mi mi-star" (or "mi mi-star-fill" for PrimeIcons)
  readonly icon = input('');
  // Short text shown in the box (step number, initials...), instead of or next to the icon
  readonly label = input<string | number>('');
  readonly variant = input<IconVariant>('soft');
  readonly size = input<IconSize>('md');
  // Circle instead of a rounded square
  readonly rounded = input(false, { transform: booleanAttribute });

  protected readonly hostClass = computed(() =>
    [
      'icon',
      `icon-${this.variant()}`,
      `icon-${this.size()}`,
      this.rounded() ? 'icon-rounded' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
}
