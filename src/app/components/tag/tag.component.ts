import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

// neutral: muted fill · outlined: surface + border · primary: solid · soft: tinted · accent: theme accent
// contrast: dark fill · glass: translucent over images · success/info/warning/danger/help: tinted statuses
export type TagVariant =
  | 'neutral'
  | 'outlined'
  | 'primary'
  | 'soft'
  | 'accent'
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
// Colors can be tuned per use with --m-tag-tone (primary/soft), --m-tag-color, --m-tag-background, --m-tag-border-color
// --m-tag-icon-color and --m-tag-dot-color.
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
  styles: `
    :host {
      --m-_tone: var(--m-tag-tone, var(--m-primary-500));
      --m-_bg: var(--m-surface-100);
      --m-_fg: var(--m-surface-700);
      --m-_border: transparent;
      --m-_font-size: 12px;
      --m-_padding: 3px 8px;
      --m-_gap: 5px;

      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      gap: var(--m-_gap);
      box-sizing: border-box;
      padding: var(--m-_padding);
      font: inherit;
      font-size: var(--m-_font-size);
      font-weight: 600;
      line-height: 1.35;
      white-space: nowrap;
      vertical-align: middle;
      color: var(--m-tag-color, var(--m-_fg));
      background: var(--m-tag-background, var(--m-_bg));
      border: 1px solid var(--m-tag-border-color, var(--m-_border));
      border-radius: var(--m-tags-radius);
    }

    i {
      font-size: calc(var(--m-_font-size) - 1px);
      color: var(--m-tag-icon-color, currentColor);
    }

    /* Sizes */
    :host(.tag-xs) {
      --m-_font-size: 11px;
      --m-_padding: 1px 6px;
      --m-_gap: 4px;
      min-width: 20px;
      font-weight: 700;
    }
    :host(.tag-md) {
      --m-_padding: 5px 12px;
      --m-_gap: 6px;
    }
    :host(.tag-lg) {
      --m-_font-size: 14px;
      --m-_padding: 6px 12px;
      --m-_gap: 8px;
    }
    :host(.tag-icon-only) {
      aspect-ratio: 1;
      padding: 0;
      min-width: calc(var(--m-_font-size) * 1.35 + 6px);
    }

    :host(.tag-uppercase) {
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    /* Variants */
    :host(.tag-outlined) {
      --m-_bg: var(--m-surface-0);
      --m-_border: var(--m-surface-200);
    }
    :host(.tag-primary) {
      --m-_bg: var(--m-_tone);
      --m-_fg: var(--m-surface-0);
      --m-_border: var(--m-_tone);
    }
    :host(.tag-soft),
    :host(.tag-success),
    :host(.tag-info),
    :host(.tag-warning),
    :host(.tag-danger),
    :host(.tag-help) {
      --m-_bg: color-mix(in srgb, var(--m-_tone) 14%, transparent);
      --m-_fg: color-mix(in srgb, var(--m-_tone) 85%, var(--m-surface-700));
    }
    :host(.tag-success) {
      --m-_tone: var(--m-tag-tone, var(--m-green-500));
    }
    :host(.tag-info) {
      --m-_tone: var(--m-tag-tone, var(--m-blue-500));
    }
    :host(.tag-warning) {
      --m-_tone: var(--m-tag-tone, var(--m-amber-500));
    }
    :host(.tag-danger) {
      --m-_tone: var(--m-tag-tone, var(--m-red-500));
    }
    :host(.tag-help) {
      --m-_tone: var(--m-tag-tone, var(--m-indigo-500));
    }
    :host(.tag-accent) {
      --m-_bg: var(--m-primary-50);
      --m-_fg: var(--m-primary-600);
    }
    :host(.tag-contrast) {
      --m-_bg: var(--m-surface-950);
      --m-_fg: var(--m-surface-0);
    }
    :host(.tag-glass) {
      --m-_bg: rgba(255, 255, 255, 0.16);
      --m-_fg: currentColor;
      backdrop-filter: blur(6px);
    }

    /* Dot display: after the variants, whose tone it keeps for the dot */
    .dot {
      flex-shrink: 0;
      width: var(--m-_dot-size);
      height: var(--m-_dot-size);
      border-radius: 50%;
      background: var(--m-tag-dot-color, var(--m-_dot, var(--m-_tone)));
    }
    :host(.tag-dot) {
      --m-_dot-size: 7px;
      --m-_gap: 6px;
    }
    :host(.tag-dot.tag-xs) {
      --m-_dot-size: 6px;
    }
    :host(.tag-dot.tag-lg) {
      --m-_dot-size: 8px;
    }
    :host(.tag-dot:not(.tag-glass)) {
      --m-_bg: var(--m-surface-0);
      --m-_fg: var(--m-surface-700);
      --m-_border: var(--m-surface-200);
    }
    :host(.tag-dot.tag-neutral),
    :host(.tag-dot.tag-outlined) {
      --m-_dot: var(--m-surface-400);
    }
    :host(.tag-dot.tag-contrast) {
      --m-_dot: var(--m-surface-950);
    }
    :host(.tag-dot.tag-glass) {
      --m-_dot: currentColor;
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
