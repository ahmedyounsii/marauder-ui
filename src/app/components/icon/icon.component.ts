import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

// Same colors as the severities of m-button and m-toast
export type IconSeverity = 'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger';

export type IconSize = 'xs' | 'sm' | 'md' | 'lg';

// Icon in a small square, tinted with its own color. Not clickable (see m-button with iconOnly).
@Component({
  selector: 'm-icon',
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
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-icon overrides them */
    :where(:host) {
      --m-icon-size: 36px;
      --m-icon-font-size: 20px;
      --m-icon-radius: 0px;
      --m-icon-color: var(--m-primary-text-color);
      --m-icon-background: color-mix(in srgb, var(--m-icon-color) 14%, transparent);
    }

    /* Sizes (md: above) */
    :where(:host(.icon-xs)) {
      --m-icon-size: 24px;
      --m-icon-font-size: 14px;
    }
    :where(:host(.icon-sm)) {
      --m-icon-size: 28px;
      --m-icon-font-size: 16px;
    }
    :where(:host(.icon-lg)) {
      --m-icon-size: 48px;
      --m-icon-font-size: 26px;
    }
    :where(:host(.icon-rounded)) {
      --m-icon-radius: 50%;
    }

    /* Dark: the tint becomes the icon color, so it has to be opaque */
    :where(:host(.icon-dark)) {
      --m-icon-background: color-mix(in srgb, var(--m-icon-color) 14%, var(--m-surface-0));
    }

    /* Severities (primary: above) */
    :where(:host(.icon-secondary)) {
      --m-icon-color: var(--m-surface-600);
    }
    :where(:host(.icon-success)) {
      --m-icon-color: var(--m-success-text-color);
    }
    :where(:host(.icon-info)) {
      --m-icon-color: var(--m-info-text-color);
    }
    :where(:host(.icon-warn)) {
      --m-icon-color: var(--m-warn-text-color);
    }
    :where(:host(.icon-danger)) {
      --m-icon-color: var(--m-danger-text-color);
    }

    :host {
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      width: var(--m-icon-size);
      height: var(--m-icon-size);
      border-radius: var(--m-icon-radius);
      font-size: var(--m-icon-font-size);
      color: var(--m-icon-color);
      background: var(--m-icon-background);
    }

    /* Dark: the two colors swapped */
    :host(.icon-dark) {
      color: var(--m-icon-background);
      background: var(--m-icon-color);
    }

    i {
      font-size: inherit;
    }

    .icon-label {
      font-size: 0.8em;
      font-weight: 700;
      line-height: 1;
    }
  `,
})
export class IconComponent {
  // Icon classes, e.g. "mi mi-star"
  readonly icon = input('');
  // Short text shown in the square (step number, initials...), instead of or next to the icon
  readonly label = input<string | number>('');
  readonly severity = input<IconSeverity>('primary');
  readonly size = input<IconSize>('md');
  // Circle instead of a square
  readonly rounded = input(false, { transform: booleanAttribute });
  // Swaps the icon color and the background: tinted icon on a solid square
  readonly dark = input(false, { transform: booleanAttribute });

  protected readonly hostClass = computed(
    () =>
      `icon icon-${this.severity()} icon-${this.size()}${this.rounded() ? ' icon-rounded' : ''}${this.dark() ? ' icon-dark' : ''}`,
  );
}
