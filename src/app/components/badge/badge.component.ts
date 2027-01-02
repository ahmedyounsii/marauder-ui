import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';

export type BadgeSeverity = 'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger';
export type BadgeSize = 'sm' | 'md' | 'lg';

// Counter or dot pinned to the top end corner of its content (an icon, a button, an avatar):
// <m-badge [value]="3" ariaLabel="3 new messages"><m-button iconOnly icon="mi mi-bell-1" /></m-badge>
// Hidden at 0 unless [showZero]. Above [max]: "99+". For a counter in a line of text: m-tag.
@Component({
  selector: 'm-badge',
  template: `
    <ng-content />
    @if (shown()) {
      <span class="badge" [class.dot]="dot()" aria-hidden="true">{{ dot() ? '' : text() }}</span>
      @if (ariaLabel()) {
        <span class="visually-hidden">{{ ariaLabel() }}</span>
      }
    }
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-badge overrides them */
    :where(:host) {
      --m-badge-size: 18px;
      --m-badge-dot-size: 9px;
      --m-badge-padding: 0 5px;
      --m-badge-font-size: 11px;
      --m-badge-font-weight: 700;
      --m-badge-radius: 999px;
      --m-badge-background: var(--m-primary-color);
      --m-badge-color: var(--m-primary-contrast-color);
      /* Ring that separates it from its content */
      --m-badge-ring: 2px solid var(--m-surface-0);
      /* Position from the top end corner: negative values push it out */
      --m-badge-top: 0;
      --m-badge-end: 0;
    }

    :where(:host(.sm)) {
      --m-badge-size: 16px;
      --m-badge-dot-size: 8px;
      --m-badge-font-size: 10px;
    }
    :where(:host(.lg)) {
      --m-badge-size: 22px;
      --m-badge-dot-size: 11px;
      --m-badge-font-size: 12px;
    }

    :where(:host(.secondary)) {
      --m-badge-background: var(--m-surface-600);
      --m-badge-color: var(--m-surface-0);
    }
    :where(:host(.success)) {
      --m-badge-background: var(--m-success-color);
      --m-badge-color: var(--m-success-contrast-color);
    }
    :where(:host(.info)) {
      --m-badge-background: var(--m-info-color);
      --m-badge-color: var(--m-info-contrast-color);
    }
    :where(:host(.warn)) {
      --m-badge-background: var(--m-amber-500);
      --m-badge-color: var(--m-warn-contrast-color);
    }
    :where(:host(.danger)) {
      --m-badge-background: var(--m-danger-color);
      --m-badge-color: var(--m-danger-contrast-color);
    }

    :host {
      position: relative;
      display: inline-flex;
      vertical-align: middle;
    }

    .badge {
      position: absolute;
      top: var(--m-badge-top);
      inset-inline-end: var(--m-badge-end);
      z-index: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-sizing: border-box;
      min-width: var(--m-badge-size);
      height: var(--m-badge-size);
      padding: var(--m-badge-padding);
      border: var(--m-badge-ring);
      border-radius: var(--m-badge-radius);
      background: var(--m-badge-background);
      color: var(--m-badge-color);
      font-size: var(--m-badge-font-size);
      font-weight: var(--m-badge-font-weight);
      line-height: 1;
      white-space: nowrap;
      pointer-events: none;
      /* Centered on the corner */
      transform: translate(50%, -50%);
    }

    :host-context([dir='rtl']) .badge {
      transform: translate(-50%, -50%);
    }

    .badge.dot {
      min-width: var(--m-badge-dot-size);
      width: var(--m-badge-dot-size);
      height: var(--m-badge-dot-size);
      padding: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'severity() + " " + size()' },
})
export class BadgeComponent {
  // Number or short text: 3, 'new'. Empty with [dot]
  readonly value = input<number | string | null>(null);
  // Above it, the badge shows "max+"
  readonly max = input(99, { transform: numberAttribute });
  // A dot without text, e.g. "something changed"
  readonly dot = input(false, { transform: booleanAttribute });
  readonly showZero = input(false, { transform: booleanAttribute });
  readonly severity = input<BadgeSeverity>('danger');
  readonly size = input<BadgeSize>('md');
  // Read by screen readers instead of the bare number: "3 new messages"
  readonly ariaLabel = input('');

  protected readonly text = computed(() => {
    const value = this.value();
    if (typeof value === 'number' && value > this.max()) return `${this.max()}+`;
    return value ?? '';
  });

  protected readonly shown = computed(() => {
    if (this.dot()) return true;
    const value = this.value();
    if (value === null || value === '') return false;
    return value !== 0 || this.showZero();
  });
}
