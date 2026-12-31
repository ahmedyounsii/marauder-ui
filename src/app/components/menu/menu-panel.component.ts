import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { focusByArrow } from '../../shared/a11y/keyboard';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { searchable } from '../../shared/text/searchable';

export type MenuItem = {
  // Text or translation key
  label?: string;
  // Icon classes, e.g. "mi mi-edit-1"
  icon?: string;
  // Called when it is picked, after the menu is closed
  command?: (event: MenuItemClick) => void;
  // Makes it a link
  href?: string;
  target?: string;
  disabled?: boolean;
  // In red, e.g. to delete something
  danger?: boolean;
  // Tick before the label: an option that is on or off
  checked?: boolean;
  // Shown at the end, e.g. "Ctrl+C". The app listens to the keys itself
  shortcut?: string;
  // Opens another menu on its side
  items?: MenuItem[];
  // A line, instead of an item
  separator?: boolean;
};

export type MenuItemClick = { item: MenuItem; event: Event };

// Where the focus goes when a menu opens: an item for the keyboard, the panel for the mouse
export type MenuFocus = 'first' | 'last' | 'panel' | 'none';

export type MenuPlace = {
  // Trigger, parent item or point, read again on scroll
  anchor: () => DOMRect;
  side: 'below' | 'beside';
  gap: number;
};

// Minimum distance to the viewport edges
const EDGE = 8;
// Space between a menu and its submenu
const SUBMENU_GAP = 4;
// The pointer can cross other items on its way to a submenu (ms)
const HOVER_DELAY = 150;
// Letters typed within this time make one search (ms)
const TYPE_DELAY = 500;

let nextId = 0;

// One level of m-menu, that draws its submenus with itself. Not to use alone: see MenuComponent.
// Rendered in the browser top layer (native popover), so nothing around it clips it.
@Component({
  selector: 'm-menu-panel',
  imports: [UiTranslatePipe],
  templateUrl: './menu-panel.component.html',
  styleUrls: ['../../shared/base.scss', './menu-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuPanelComponent {
  readonly items = input<readonly MenuItem[]>([]);
  readonly ariaLabel = input('');
  readonly picked = output<MenuItemClick>();
  // Escape, or the arrow back to the parent item
  readonly left = output<void>();

  readonly panelId = `m-menu-${nextId++}`;
  readonly open = signal(false);
  protected readonly positioned = signal(false);
  // Index of the item whose submenu is open
  protected readonly opened = signal(-1);

  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly elements = viewChildren<ElementRef<HTMLElement>>('element');
  private readonly submenus = viewChildren(MenuPanelComponent);
  private place?: MenuPlace;
  private hovering?: ReturnType<typeof setTimeout>;
  private typed = '';
  private typedAt = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.hovering));
  }

  show(place: MenuPlace, focus: MenuFocus) {
    this.place = place;
    this.open.set(true);
    this.positioned.set(false);
    this.opened.set(-1);
    this.typed = '';
    const panel = this.panel().nativeElement;
    if (!panel.matches(':popover-open')) panel.showPopover();
    // Measured once the items are drawn
    afterNextRender(
      () => {
        if (!this.open()) return;
        this.reposition();
        this.positioned.set(true);
        this.focus(focus);
      },
      { injector: this.injector },
    );
  }

  hide() {
    clearTimeout(this.hovering);
    if (!this.open()) return;
    this.closeSubmenu();
    this.open.set(false);
    this.panel().nativeElement.hidePopover();
  }

  // Under the trigger, or beside the parent item. On the other side when there is no room, and
  // always inside the viewport. From right to left, everything is the other way round
  reposition() {
    if (!this.place || !this.open()) return;
    const { anchor, side, gap } = this.place;
    const panel = this.panel().nativeElement;
    const target = anchor();
    const { offsetWidth: width, offsetHeight: height } = panel;
    const { clientWidth, clientHeight } = this.document.documentElement;
    const rtl = this.isRtl();
    let { left, top } = target;

    if (side === 'below') {
      const above = target.top - gap - height;
      const fits = target.bottom + gap + height <= clientHeight - EDGE;
      top = fits || above < EDGE ? target.bottom + gap : above;
      if (rtl) left = target.right - width;
    } else {
      const after = target.right + gap;
      const before = target.left - gap - width;
      const fitsAfter = after + width <= clientWidth - EDGE;
      const fitsBefore = before >= EDGE;
      left = (rtl ? fitsBefore || !fitsAfter : !fitsAfter && fitsBefore) ? before : after;
      // Its first item lines up with the parent one
      top -= parseFloat(getComputedStyle(panel).paddingTop) + panel.clientTop;
    }
    const inside = (at: number, size: number, room: number) =>
      Math.max(EDGE, Math.min(at, room - size - EDGE));
    panel.style.left = `${inside(left, width, clientWidth)}px`;
    panel.style.top = `${inside(top, height, clientHeight)}px`;
  }

  private isRtl(): boolean {
    return getComputedStyle(this.panel().nativeElement).direction === 'rtl';
  }

  private itemElements(): HTMLElement[] {
    return this.elements().map(({ nativeElement }) => nativeElement);
  }

  private focus(focus: MenuFocus) {
    if (focus === 'none') return;
    const elements = this.itemElements();
    const target =
      focus === 'panel' ? undefined : focus === 'first' ? elements[0] : elements.at(-1);
    (target ?? this.panel().nativeElement).focus({ preventScroll: true });
  }

  // Element of an item: the separators have none
  private elementOf(index: number): HTMLElement | undefined {
    return this.itemElements().find((element) => element.dataset['index'] === String(index));
  }

  private submenuOf(index: number): MenuPanelComponent | undefined {
    const place = this.items()
      .slice(0, index)
      .filter((item) => !item.separator && item.items?.length).length;
    return this.submenus()[place];
  }

  private openSubmenu(index: number, focus: MenuFocus) {
    clearTimeout(this.hovering);
    const element = this.elementOf(index);
    const submenu = this.submenuOf(index);
    if (!element || !submenu || this.items()[index].disabled) return;
    if (this.opened() !== index) this.closeSubmenu();
    this.opened.set(index);
    // As high as its item, but away from the edge of the menu
    const anchor = () => {
      const { left, width } = this.panel().nativeElement.getBoundingClientRect();
      const { top, height } = element.getBoundingClientRect();
      return new DOMRect(left, top, width, height);
    };
    submenu.show({ anchor, side: 'beside', gap: SUBMENU_GAP }, focus);
  }

  private closeSubmenu() {
    if (this.opened() < 0) return;
    this.submenuOf(this.opened())?.hide();
    this.opened.set(-1);
  }

  protected leaveSubmenu(index: number) {
    this.closeSubmenu();
    this.elementOf(index)?.focus({ preventScroll: true });
  }

  protected onClick(item: MenuItem, index: number, event: MouseEvent) {
    if (item.disabled) {
      event.preventDefault();
      return;
    }
    if (item.items?.length) {
      // detail is 0 for a click made with Enter or Space
      this.openSubmenu(index, event.detail ? 'none' : 'first');
      return;
    }
    this.picked.emit({ item, event });
  }

  // The highlight follows the mouse, and the submenus open under it
  protected onEnter(index: number, event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(this.hovering);
    const item = this.items()[index];
    const isOpen = this.opened() === index;
    if (this.opened() < 0) this.elementOf(index)?.focus({ preventScroll: true });
    if (isOpen) return;
    this.hovering = setTimeout(() => {
      if (!this.open()) return;
      this.closeSubmenu();
      this.elementOf(index)?.focus({ preventScroll: true });
      if (item.items?.length) this.openSubmenu(index, 'none');
    }, HOVER_DELAY);
  }

  // In the submenu: it stays open
  protected onSubmenuEnter() {
    clearTimeout(this.hovering);
  }

  protected onScroll() {
    this.closeSubmenu();
  }

  protected onKeydown(event: KeyboardEvent) {
    const { key } = event;
    // m-menu closes everything
    if (key === 'Tab') return;
    // Not for the menu around, nor for a dialog
    event.stopPropagation();
    const elements = this.itemElements();
    const target = event.target as HTMLElement;
    const element = elements.find((other) => other === target);
    const index = element ? Number(element.dataset['index']) : -1;
    const rtl = this.isRtl();

    if (key === 'Escape' || key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      event.preventDefault();
      if (key !== 'Escape' && this.place?.side !== 'beside') return;
      this.left.emit();
    } else if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      event.preventDefault();
      if (index >= 0) this.openSubmenu(index, 'first');
    } else if (!element && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
      // The focus is still on the panel
      event.preventDefault();
      this.focus(key === 'ArrowDown' || key === 'Home' ? 'first' : 'last');
    } else if (key === ' ' && !this.typing()) {
      // Also on the links
      event.preventDefault();
      element?.click();
    } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      this.typeahead(key, element);
    } else if (focusByArrow(event, elements, 'vertical')) {
      this.closeSubmenu();
    }
  }

  private typing(): boolean {
    return !!this.typed && Date.now() - this.typedAt < TYPE_DELAY;
  }

  // Letters go to the next item that starts with them
  private typeahead(key: string, from: HTMLElement | undefined) {
    this.typed = (this.typing() ? this.typed : '') + searchable(key);
    this.typedAt = Date.now();
    const elements = this.itemElements();
    // One letter: from the next item, so that typing it again goes on. More: the same one can stay
    const start = (from ? elements.indexOf(from) : -1) + (this.typed.length > 1 && from ? 0 : 1);
    const ordered = [...elements.slice(start), ...elements.slice(0, start)];
    const match = ordered.find((element) =>
      searchable(element.querySelector('.label')?.textContent?.trim() ?? '').startsWith(this.typed),
    );
    if (!match) return;
    this.closeSubmenu();
    match.focus();
  }
}
