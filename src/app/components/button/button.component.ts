import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

export type ButtonSeverity = 'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger';
// filled: solid · outlined: transparent with a border · text: transparent, tinted on hover
export type ButtonVariant = 'filled' | 'outlined' | 'text';
// md: as tall as the inputs (--m-input-height) · sm: 34px · xs: 32px
export type ButtonSize = 'xs' | 'sm' | 'md';

// Button, or link that looks like one with [href]. The label is its content:
// <m-button icon="mi mi-tick" (click)="save()">Save</m-button>
// Listen to (click) as on a native button: it isn't sent while disabled or loading.
// Colors follow the theme and can be tuned per use with --m-btn-bg, --m-btn-bg-hover,
// --m-btn-bg-active, --m-btn-color (filled) and --m-btn-accent (outlined and text).
@Component({
  selector: 'm-button',
  imports: [NgTemplateOutlet],
  template: `
    @if (href() && !isDisabled()) {
      <a
        class="btn"
        [href]="href()"
        [attr.target]="target() || null"
        [attr.rel]="target() === '_blank' ? 'noopener' : null"
        [attr.aria-label]="ariaLabel() || null"
      >
        <ng-container [ngTemplateOutlet]="content" />
      </a>
    } @else {
      <button
        class="btn"
        [type]="type()"
        [disabled]="isDisabled()"
        [attr.aria-label]="ariaLabel() || null"
        [attr.aria-busy]="loading() || null"
      >
        <ng-container [ngTemplateOutlet]="content" />
      </button>
    }

    <ng-template #content>
      @if (loading()) {
        <i class="mi mi-loading mi-spin" aria-hidden="true"></i>
      } @else if (icon()) {
        <i [class]="icon()" [class.end]="iconPos() === 'right'" aria-hidden="true"></i>
      }
      <span class="label"><ng-content /></span>
      @if (badge()) {
        <span class="badge">{{ badge() }}</span>
      }
    </ng-template>
  `,
  styleUrls: ['../../shared/base.scss', './button.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()' },
})
export class ButtonComponent {
  readonly severity = input<ButtonSeverity>('primary');
  readonly variant = input<ButtonVariant>('filled');
  readonly size = input<ButtonSize>('md');
  // Icon classes, e.g. "mi mi-tick"
  readonly icon = input('');
  readonly iconPos = input<'left' | 'right'>('left');
  // Square button holding the icon only: give it an ariaLabel
  readonly iconOnly = input(false, { transform: booleanAttribute });
  // Counter after the label, hidden when 0 or missing
  readonly badge = input<string | number | null>(null);
  // Full width
  readonly block = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  // Spinner in place of the icon, and no click meanwhile
  readonly loading = input(false, { transform: booleanAttribute });
  // 'submit' sends the form around it
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  // Makes it a link
  readonly href = input('');
  readonly target = input('');
  readonly ariaLabel = input('');

  protected readonly isDisabled = computed(() => this.disabled() || this.loading());

  protected readonly hostClass = computed(() =>
    [
      this.severity(),
      this.variant(),
      this.size(),
      this.iconOnly() ? 'icon-only' : '',
      this.block() ? 'block' : '',
      this.isDisabled() ? 'disabled' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );
}
