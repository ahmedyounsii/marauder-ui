import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ButtonComponent } from '../button/button.component';
import { IconComponent, type IconSeverity } from '../icon/icon.component';
import { AppToast, ToastService } from '../../services/toast/toast.service';

// Look of the icon, by type of toast. A toast can bring its own icon, which keeps the color
const ICONS: Record<AppToast['type'], { severity: IconSeverity; icon: string }> = {
  success: { severity: 'success', icon: 'mi mi-tick-circle' },
  info: { severity: 'info', icon: 'mi mi-info-circle' },
  warn: { severity: 'warn', icon: 'mi mi-warning-triangle' },
  error: { severity: 'danger', icon: 'mi mi-close-circle' },
};

// The app-wide toast (ToastService), at the bottom corner of every page. Mount it once in the app
// root. "View" (shown when the toast has a link) hides it and emits (viewLink): the app navigates
@Component({
  selector: 'm-toast',
  imports: [UiTranslatePipe, ButtonComponent, IconComponent],
  template: `
    @if (toasts.current(); as toast) {
      <div class="toast" [class]="toast.type" role="status" aria-live="polite">
        @if (toast.image) {
          <img class="toast-image" [src]="toast.image" alt="" />
        } @else {
          <m-icon size="xs" [icon]="toast.icon || icons[toast.type].icon" [severity]="icons[toast.type].severity" />
        }
        <div class="toast-body">
          @if (toast.title) {
            <strong class="toast-title">{{ toast.title }}</strong>
          }
          <span class="toast-message">{{ toast.message }}</span>
        </div>
        @if (toast.link) {
          <m-button size="xs" (click)="open()">{{ 'chat.view' | mTranslate }}</m-button>
        }
        <m-button severity="secondary" variant="text" size="xs" iconOnly icon="mi mi-close" [ariaLabel]="'common.close' | mTranslate" (click)="toasts.hide()" />
      </div>
    }
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-toast overrides them */
    :where(:host) {
      --m-toast-width: 380px;
      --m-toast-offset: 24px;
      --m-toast-padding: 12px 12px 12px 14px;
      --m-toast-gap: 12px;
      --m-toast-radius: var(--m-card-radius);
      --m-toast-background: var(--m-surface-0);
      --m-toast-border: var(--m-global-border);
      --m-toast-shadow: var(--m-shadow-lg);
      --m-toast-title-font-size: 0.875rem;
      --m-toast-title-color: var(--m-surface-800);
      --m-toast-message-font-size: 0.8rem;
      --m-toast-message-color: var(--m-surface-600);
      --m-toast-image-size: 40px;

      /* Left border and icon, by type */
      --m-toast-info-color: var(--m-info-color);
      --m-toast-success-color: var(--m-success-color);
      --m-toast-warn-color: var(--m-warn-color);
      --m-toast-error-color: var(--m-danger-color);
    }

    @media (max-width: 600px) {
      :where(:host) {
        --m-toast-offset: 16px;
      }
    }

    .toast {
      --m-_color: var(--m-toast-info-color);

      position: fixed;
      right: var(--m-toast-offset);
      bottom: var(--m-toast-offset);
      z-index: 1100;
      display: flex;
      align-items: center;
      gap: var(--m-toast-gap);
      width: min(var(--m-toast-width), calc(100vw - 32px));
      padding: var(--m-toast-padding);
      border: var(--m-toast-border);
      border-left: 4px solid var(--m-_color);
      border-radius: var(--m-toast-radius);
      background: var(--m-toast-background);
      color: var(--m-surface-700);
      box-shadow: var(--m-toast-shadow);
      animation: toast-in 0.2s ease-out;
    }

    .toast.success {
      --m-_color: var(--m-toast-success-color);
    }

    .toast.error {
      --m-_color: var(--m-toast-error-color);
    }

    .toast.warn {
      --m-_color: var(--m-toast-warn-color);
    }

    m-icon {
      --m-icon-color: var(--m-_color);
    }

    .toast-image {
      flex-shrink: 0;
      width: var(--m-toast-image-size);
      height: var(--m-toast-image-size);
      border-radius: 50%;
      object-fit: cover;
    }

    .toast-body {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .toast-title {
      font-size: var(--m-toast-title-font-size);
      color: var(--m-toast-title-color);
    }

    .toast-message {
      overflow: hidden;
      font-size: var(--m-toast-message-font-size);
      color: var(--m-toast-message-color);
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastComponent {
  readonly toasts = inject(ToastService);
  protected readonly icons = ICONS;
  readonly viewLink = output<NonNullable<AppToast['link']>>();

  open() {
    const link = this.toasts.current()?.link;
    this.toasts.hide();
    if (link) this.viewLink.emit(link);
  }
}
