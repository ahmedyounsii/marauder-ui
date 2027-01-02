import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  model,
  PLATFORM_ID,
  signal,
  viewChild,
  DOCUMENT
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { UiTranslatePipe } from '../../i18n/translate.pipe';
import { ButtonComponent } from '../../../components/button/button.component';

let nextId = 0;

const CONTROLS =
  'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled)';

// Modal on the native <dialog>: top layer, focus trap and Escape come from the browser.
// Bind [(open)]; closes on the close button, Escape and a backdrop click.
// Slots: default body, [dialogHeader] (next to the title), [dialogFooter] (sticks under the body,
// .dialog-actions lines buttons up on the right).
// Selects and popovers inside open in the top layer above it, nothing to wire.
@Component({
    selector: 'm-dialog',
    imports: [UiTranslatePipe, ButtonComponent],
    templateUrl: './dialog.component.html',
    styleUrls: ['../../base.scss', './dialog.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DialogComponent {
  private document = inject(DOCUMENT);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  open = model(false);
  header = input<string | null>(null);
  // False while saving: Escape, the backdrop and the close button do nothing
  closable = input(true);
  dismissableMask = input(true);
  // Max width, narrowed to the screen with a 12px margin on each side.
  // Empty: --m-dialog-width (480px)
  width = input('');

  readonly titleId = `m-dialog-title-${nextId++}`;
  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private body = viewChild.required<ElementRef<HTMLElement>>('body');
  // The body scrolls and has no control to focus: it takes the focus itself, for the arrow keys
  protected readonly scrollable = signal(false);
  // A drag that starts in the panel and ends on the backdrop must not close it
  private pressedBackdrop = false;

  constructor() {
    // After render: the buttons inside must be there to receive the focus
    afterRenderEffect((onCleanup) => {
      if (!this.isBrowser) return;
      const el = this.dialog().nativeElement;
      if (!this.open()) {
        if (el.open) el.close();
        return;
      }
      if (!el.open) {
        el.showModal();
        this.focusContent(el);
      }
      // The page can't scroll while open
      const body = this.document.body;
      const overflow = body.style.overflow;
      body.style.overflow = 'hidden';
      onCleanup(() => (body.style.overflow = overflow));
    });

    // Its size changes when the dialog opens, and with the screen
    afterRenderEffect((onCleanup) => {
      if (!this.isBrowser || !this.open()) return;
      const el = this.body().nativeElement;
      const observer = new ResizeObserver(() =>
        this.scrollable.set(el.scrollHeight > el.clientHeight && !el.querySelector(CONTROLS)),
      );
      observer.observe(el);
      onCleanup(() => observer.disconnect());
    });
  }

  // First control of the body or footer rather than the close button, unless one asks for the
  // focus with autofocus
  private focusContent(el: HTMLDialogElement) {
    if (el.querySelector('[autofocus]')) return;
    for (const part of ['.dialog-body', '.dialog-footer']) {
      const control = el.querySelector(part)?.querySelector<HTMLElement>(CONTROLS);
      if (control) return control.focus();
    }
  }

  close() {
    if (this.closable()) this.open.set(false);
  }

  // Escape: the browser would close it on its own, keep the open state in charge
  onCancel(event: Event) {
    event.preventDefault();
    this.close();
  }

  onPointerDown(event: PointerEvent) {
    this.pressedBackdrop = event.target === this.dialog().nativeElement;
  }

  onClick(event: MouseEvent) {
    const onBackdrop = event.target === this.dialog().nativeElement;
    if (onBackdrop && this.pressedBackdrop && this.dismissableMask()) this.close();
    this.pressedBackdrop = false;
  }
}
