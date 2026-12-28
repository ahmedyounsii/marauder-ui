import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AppToast, ToastService } from '../../services/toast/toast.service';

// The m-wide toast (ToastService), at the bottom corner of every page. Mount it once in the app
// root. "View" (shown when the toast has a link) hides it and emits (viewLink): the app navigates
@Component({
  selector: 'm-toast',
  imports: [TranslatePipe],
  template: `
    @if (toasts.current(); as toast) {
      <div class="toast" [class]="toast.type" role="status" aria-live="polite">
        @if (toast.image) {
          <img class="toast-image" [src]="toast.image" alt="" />
        } @else if (toast.icon) {
          <span class="toast-icon"><i [class]="toast.icon" aria-hidden="true"></i></span>
        }
        <div class="toast-body">
          @if (toast.title) {
            <strong class="toast-title">{{ toast.title }}</strong>
          }
          <span class="toast-message">{{ toast.message }}</span>
        </div>
        @if (toast.link) {
          <button type="button" class="m-btn m-btn-xs" (click)="open()">
            {{ 'chat.view' | translate }}
          </button>
        }
        <button
          type="button"
          class="m-btn-close"
          [attr.aria-label]="'common.close' | translate"
          (click)="toasts.hide()"
        >
          <i class="mi mi-close" aria-hidden="true"></i>
        </button>
      </div>
    }
  `,
  styles: `
    .toast {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 1100;
      display: flex;
      align-items: center;
      gap: 12px;
      width: min(380px, calc(100vw - 32px));
      padding: 12px 12px 12px 14px;
      border: var(--m-global-border);
      border-left: 4px solid var(--m-primary-500);
      border-radius: var(--m-card-radius);
      background: var(--m-surface-0);
      color: var(--m-surface-700);
      box-shadow: var(--m-shadow-lg);
      animation: toast-in 0.2s ease-out;
    }

    .toast.success {
      border-left-color: var(--m-green-500);
    }

    .toast.error {
      border-left-color: var(--m-red-500);
    }

    .toast.warn {
      border-left-color: var(--m-orange-500);
    }

    .toast-image,
    .toast-icon {
      flex-shrink: 0;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      object-fit: cover;
    }

    .toast-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--m-primary-50);
      color: var(--m-primary-600);
      font-size: 1.1rem;
    }

    .toast-body {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .toast-title {
      font-size: 0.875rem;
      color: var(--m-surface-800);
    }

    .toast-message {
      overflow: hidden;
      font-size: 0.8rem;
      color: var(--m-surface-500);
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    @media (max-width: 600px) {
      .toast {
        right: 16px;
        bottom: 16px;
      }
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
  readonly viewLink = output<NonNullable<AppToast['link']>>();

  open() {
    const link = this.toasts.current()?.link;
    this.toasts.hide();
    if (link) this.viewLink.emit(link);
  }
}
