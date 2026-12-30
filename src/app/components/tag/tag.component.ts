import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

// neutral: muted fill · primary: solid
// contrast: dark fill · glass: translucent over images · success/info/warning/danger/help: tinted statuses
export type TagVariant =
  | 'neutral'
  | 'primary'
  | 'contrast'
  | 'glass'
  | 'success'
  | 'info'
  | 'warning'
  | 'danger'
  | 'help';

export type TagSize = 'xs' | 'sm' | 'md' | 'lg';

// filled: the variant colors the whole tag · dot: plain tag, the variant only colors a dot on its left
export type TagDisplay = 'filled' | 'dot';

// Every non clickable tag, badge and counter of the app (buttons keep their own styles).
@Component({
  selector: 'm-tag',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()' },
  template: `
    @if (display() === 'dot') {
      <span class="dot" aria-hidden="true"></span>
    }
    @if (icon()) {
      <i [class]="icon()" aria-hidden="true"></i>
    }
    <ng-content />
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-tag overrides them */
    :where(:host) {
      --m-tag-padding: 3px 8px;
      --m-tag-gap: 5px;
      --m-tag-font-size: 12px;
      --m-tag-font-weight: 600;
      --m-tag-radius: 0px;
      /* Main color of the primary tag, the statuses and the dot */
      --m-tag-tone: var(--m-primary-500);
      --m-tag-background: var(--m-surface-100);
      --m-tag-color: var(--m-surface-700);
      --m-tag-border-color: transparent;
      --m-tag-icon-color: currentColor;
      --m-tag-dot-size: 7px;
      --m-tag-dot-color: var(--m-tag-tone);
    }

    /* Sizes (sm: above) */
    :where(:host(.tag-xs)) {
      --m-tag-padding: 1px 6px;
      --m-tag-gap: 4px;
      --m-tag-font-size: 11px;
      --m-tag-font-weight: 700;
      --m-tag-dot-size: 6px;
    }
    :where(:host(.tag-md)) {
      --m-tag-padding: 5px 12px;
      --m-tag-gap: 6px;
    }
    :where(:host(.tag-lg)) {
      --m-tag-padding: 6px 12px;
      --m-tag-gap: 8px;
      --m-tag-font-size: 14px;
      --m-tag-dot-size: 8px;
    }
    :where(:host(.tag-icon-only)) {
      --m-tag-padding: 0;
    }

    /* Variants */
    :where(:host(.tag-primary)) {
      --m-tag-background: var(--m-tag-tone);
      --m-tag-color: var(--m-primary-contrast-color);
      --m-tag-border-color: var(--m-tag-tone);
    }
    :where(
      :host(.tag-success),
      :host(.tag-info),
      :host(.tag-warning),
      :host(.tag-danger),
      :host(.tag-help)
    ) {
      --m-tag-background: color-mix(in srgb, var(--m-tag-tone) 14%, transparent);
      /* 4.5:1 at least on this background, with every surface color, in light and dark mode */
      --m-tag-color: color-mix(in srgb, var(--m-tag-tone) 45%, var(--m-surface-950));
    }
    :where(:host(.tag-success)) {
      --m-tag-tone: var(--m-green-500);
    }
    :where(:host(.tag-info)) {
      --m-tag-tone: var(--m-blue-500);
    }
    :where(:host(.tag-warning)) {
      --m-tag-tone: var(--m-amber-500);
    }
    :where(:host(.tag-danger)) {
      --m-tag-tone: var(--m-red-500);
    }
    :where(:host(.tag-help)) {
      --m-tag-tone: var(--m-indigo-500);
    }
    :where(:host(.tag-contrast)) {
      --m-tag-background: var(--m-surface-950);
      --m-tag-color: var(--m-surface-0);
    }
    :where(:host(.tag-glass)) {
      --m-tag-background: rgba(255, 255, 255, 0.16);
      --m-tag-color: currentColor;
    }

    /* Dot display: after the variants, whose tone it keeps for the dot */
    :where(:host(.tag-dot)) {
      --m-tag-gap: 6px;
    }
    :where(:host(.tag-dot:not(.tag-glass))) {
      --m-tag-background: var(--m-surface-0);
      --m-tag-color: var(--m-surface-700);
      --m-tag-border-color: var(--m-surface-200);
    }
    :where(:host(.tag-dot.tag-neutral)) {
      --m-tag-dot-color: var(--m-surface-400);
    }
    :where(:host(.tag-dot.tag-contrast)) {
      --m-tag-dot-color: var(--m-surface-950);
    }
    :where(:host(.tag-dot.tag-glass)) {
      --m-tag-dot-color: currentColor;
    }

    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      gap: var(--m-tag-gap);
      box-sizing: border-box;
      padding: var(--m-tag-padding);
      font: inherit;
      font-size: var(--m-tag-font-size);
      font-weight: var(--m-tag-font-weight);
      line-height: 1.35;
      white-space: nowrap;
      vertical-align: middle;
      color: var(--m-tag-color);
      background: var(--m-tag-background);
      border: 1px solid var(--m-tag-border-color);
      border-radius: var(--m-tag-radius);
    }

    :host(.tag-xs) {
      min-width: 20px;
    }

    :host(.tag-icon-only) {
      aspect-ratio: 1;
      min-width: calc(var(--m-tag-font-size) * 1.35 + 6px);
    }

    :host(.tag-uppercase) {
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    :host(.tag-glass) {
      backdrop-filter: blur(6px);
    }

    i {
      font-size: calc(var(--m-tag-font-size) - 1px);
      color: var(--m-tag-icon-color);
    }

    .dot {
      flex-shrink: 0;
      width: var(--m-tag-dot-size);
      height: var(--m-tag-dot-size);
      border-radius: 50%;
      background: var(--m-tag-dot-color);
    }
  `,
})
export class TagComponent {
  readonly variant = input<TagVariant>('neutral');
  readonly size = input<TagSize>('sm');
  // 'dot': plain tag with a dot in the variant's color on its left (statuses)
  readonly display = input<TagDisplay>('filled');
  // Icon classes, e.g. "mi mi-star" (or "mi mi-star-fill" for PrimeIcons)
  readonly icon = input('');
  readonly uppercase = input(false, { transform: booleanAttribute });
  // Square holding the icon only (no text)
  readonly iconOnly = input(false, { transform: booleanAttribute });

  protected readonly hostClass = computed(() =>
    [
      'tag',
      `tag-${this.variant()}`,
      `tag-${this.size()}`,
      this.display() === 'dot' ? 'tag-dot' : '',
      this.uppercase() ? 'tag-uppercase' : '',
      this.iconOnly() ? 'tag-icon-only' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
}
