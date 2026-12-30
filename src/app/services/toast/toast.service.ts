import { Injectable, signal } from '@angular/core';

export interface AppToast {
  type: 'success' | 'error' | 'warn' | 'info';
  title?: string;
  message: string;
  // Icon classes, in place of the one of the type
  icon?: string;
  // Picture url, in place of the icon
  image?: string | null;
  // Where "View" leads
  link?: { commands: string[]; queryParams?: Record<string, string> };
}

// The app-wide toast (m-toast, mounted once in the app root): one at a time, the newest replacing the
// one shown, hidden after a few seconds
@Injectable({ providedIn: 'root' })
export class ToastService {
  private static readonly DURATION_MS = 5000;

  private readonly currentSignal = signal<AppToast | null>(null);
  readonly current = this.currentSignal.asReadonly();
  private timer: ReturnType<typeof setTimeout> | null = null;

  show(toast: AppToast) {
    this.currentSignal.set(toast);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.hide(), ToastService.DURATION_MS);
  }

  hide() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.currentSignal.set(null);
  }
}
