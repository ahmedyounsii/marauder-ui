import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  type MenuFocus,
  type MenuItem,
  type MenuItemClick,
  MenuPanelComponent,
} from './menu-panel.component';

// The trigger may be a component holding the button (m-button)
const controlOf = (element: HTMLElement): HTMLElement =>
  element.querySelector<HTMLElement>('button, a') ?? element;

// Menu of actions, with submenus: [items] says what is in it. Opened by a button with
// [mMenuTrigger], by a right click with [mContextMenu], or with toggle($event).
// Closes on a pick, an outside click, Escape, Tab and resize. Arrows, Home / End, Enter, Space and
// letters move in it.
@Component({
  selector: 'm-menu',
  imports: [MenuPanelComponent],
  template: `
    <m-menu-panel
      [items]="items()"
      [ariaLabel]="ariaLabel()"
      (picked)="pick($event)"
      (left)="hide()"
      (keydown.tab)="hide()"
      (keydown.shift.tab)="hide()"
    />
  `,
  // Defaults of the variables. :where() keeps them weak: any rule on m-menu overrides them
  styleUrl: '../../shared/base.scss',
  styles: `
    :where(:host) {
      --m-menu-min-width: 180px;
      --m-menu-max-width: 320px;
      --m-menu-padding: 4px;
      --m-menu-border: var(--m-global-border);
      --m-menu-radius: var(--m-card-radius);
      --m-menu-background: var(--m-surface-0);
      --m-menu-color: var(--m-surface-700);
      --m-menu-shadow: var(--m-shadow-md);
      --m-menu-font-size: 14px;
      --m-menu-item-padding: 0.35rem 0.75rem;
      --m-menu-item-gap: 10px;
      --m-menu-item-radius: var(--m-card-radius);
      --m-menu-item-active-background: var(--m-surface-100);
      --m-menu-focus-color: var(--m-primary-color);
      --m-menu-icon-size: 1em;
      --m-menu-danger-color: var(--m-red-600);
      --m-menu-shortcut-color: var(--m-surface-600);
      --m-menu-separator-color: var(--m-surface-200);
      --m-menu-separator-margin: 4px 0;
    }

    :host {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuComponent {
  readonly items = input<readonly MenuItem[]>([]);
  readonly ariaLabel = input('');
  // Space between the trigger and the menu
  readonly offset = input(4, { transform: numberAttribute });
  // An item was picked, whether it has a command or not
  readonly itemClick = output<MenuItemClick>();
  readonly closed = output<void>();

  readonly open = signal(false);
  // What opened it, null for a point of the page
  readonly trigger = signal<HTMLElement | null>(null);

  private readonly document = inject(DOCUMENT);
  private readonly panel = viewChild.required(MenuPanelComponent);
  // Gets the focus back
  private origin: HTMLElement | null = null;
  private listeners?: AbortController;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.listeners?.abort());
  }

  get panelId(): string {
    return this.panel().panelId;
  }

  // From the click of a button, or at an element
  toggle(trigger: Event | HTMLElement) {
    const element = this.elementOf(trigger);
    const wasHere = this.open() && element === this.trigger();
    this.hide();
    if (!wasHere) this.show(trigger);
  }

  show(trigger: Event | HTMLElement, focus?: MenuFocus) {
    const element = this.elementOf(trigger);
    if (!element) return;
    // A click made with Enter or Space has no detail
    const byMouse = trigger instanceof MouseEvent && trigger.detail > 0;
    this.start(
      controlOf(element),
      element,
      () => element.getBoundingClientRect(),
      this.offset(),
      focus ?? (byMouse ? 'panel' : 'first'),
    );
  }

  // At the pointer, from a (contextmenu) event. Also sent by the keyboard (Shift + F10)
  showAt(event: MouseEvent) {
    event.preventDefault();
    const { clientX, clientY } = event;
    const target = event.target as HTMLElement;
    const byMouse = event.button === 2 || (event as PointerEvent).pointerType === 'touch';
    const rect =
      clientX || clientY ? new DOMRect(clientX, clientY, 0, 0) : target.getBoundingClientRect();
    const active = this.document.activeElement as HTMLElement | null;
    this.start(active, null, () => rect, 0, byMouse ? 'panel' : 'first');
  }

  // The focus goes back to the trigger, unless it is already somewhere else
  hide() {
    if (!this.open()) return;
    const host = this.origin;
    const active = this.document.activeElement;
    const inside = !!active?.closest(`#${this.panelId}`);
    this.listeners?.abort();
    this.panel().hide();
    this.open.set(false);
    this.trigger.set(null);
    this.origin = null;
    if (inside || active === this.document.body) host?.focus({ preventScroll: true });
    this.closed.emit();
  }

  protected pick(click: MenuItemClick) {
    this.hide();
    click.item.command?.(click);
    this.itemClick.emit(click);
  }

  private elementOf(trigger: Event | HTMLElement): HTMLElement | null {
    return trigger instanceof Event
      ? ((trigger.currentTarget ?? trigger.target) as HTMLElement | null)
      : trigger;
  }

  private start(
    origin: HTMLElement | null,
    trigger: HTMLElement | null,
    anchor: () => DOMRect,
    gap: number,
    focus: MenuFocus,
  ) {
    this.hide();
    this.origin = origin;
    this.trigger.set(trigger);
    this.open.set(true);
    this.panel().show({ anchor, side: 'below', gap }, focus);
    this.listen();
  }

  private listen() {
    this.listeners = new AbortController();
    const options = { signal: this.listeners.signal, capture: true };
    const isInside = (event: Event) => {
      const target = event.target as Node;
      return (
        !!this.document.getElementById(this.panelId)?.contains(target) ||
        !!this.trigger()?.contains(target)
      );
    };
    const leave = (event: Event) => {
      if (!isInside(event)) this.hide();
    };
    this.document.addEventListener('pointerdown', leave, options);
    this.document.addEventListener('focusin', leave, options);
    this.document.addEventListener(
      'scroll',
      (event) => {
        if (isInside(event)) return;
        // At a point of the page that has moved away
        if (this.trigger()) this.panel().reposition();
        else this.hide();
      },
      { ...options, passive: true },
    );
    this.document.defaultView?.addEventListener('resize', () => this.hide(), options);
  }
}

// Button that opens a menu, on a <button> or a m-button:
// <m-button [mMenuTrigger]="menu">Actions</m-button> <m-menu #menu [items]="items" />
@Directive({
  selector: '[mMenuTrigger]',
  host: {
    '(click)': 'mMenuTrigger().toggle($event)',
    '(keydown.arrowdown)': 'openBy($event, "first")',
    '(keydown.arrowup)': 'openBy($event, "last")',
  },
})
export class MenuTriggerDirective {
  readonly mMenuTrigger = input.required<MenuComponent>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const injector = inject(Injector);
    effect(() => {
      const menu = this.mMenuTrigger();
      const open = menu.open() && menu.trigger() === this.host;
      // The button of a m-button must be there
      untracked(() =>
        afterNextRender(
          () => {
            const control = controlOf(this.host);
            control.setAttribute('aria-haspopup', 'menu');
            control.setAttribute('aria-expanded', String(open));
            if (open) control.setAttribute('aria-controls', menu.panelId);
            else control.removeAttribute('aria-controls');
          },
          { injector },
        ),
      );
    });
  }

  protected openBy(event: Event, focus: MenuFocus) {
    event.preventDefault();
    const menu = this.mMenuTrigger();
    if (menu.open()) menu.hide();
    menu.show(this.host, focus);
  }
}

// Opens a menu with a right click (or a long press, on Android) on an element:
// <div [mContextMenu]="menu">...</div> <m-menu #menu [items]="items" />
@Directive({
  selector: '[mContextMenu]',
  host: { '(contextmenu)': 'mContextMenu().showAt($event)' },
})
export class ContextMenuDirective {
  readonly mContextMenu = input.required<MenuComponent>();
}
