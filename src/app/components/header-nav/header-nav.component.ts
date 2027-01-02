import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  inject,
  input,
  linkedSignal,
  model,
  output,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { injectIsMobile } from '../bottom-drawer/bottom-drawer.component';
import { ButtonComponent } from '../button/button.component';
import { DrawerComponent } from '../drawer/drawer.component';
import { type MenuItem } from '../menu/menu-panel.component';
import { MenuComponent, MenuTriggerDirective } from '../menu/menu.component';

// Same shape as SidebarItem: the same items work in both
export interface HeaderNavItem {
  // Text or translation key
  label: string;
  // Icon classes, e.g. "mi mi-home-1"
  icon?: string;
  // Makes it a link
  href?: string;
  target?: string;
  disabled?: boolean;
  // Items under this one, that opens a menu with them instead of being a link
  items?: readonly HeaderNavItem[];
  // Value of [(active)] for this item, unique in the header. Its href by default, or else its label
  id?: string;
  // Anything the app needs back in (itemClick), e.g. a route
  data?: unknown;
}

export interface HeaderNavItemClick {
  item: HeaderNavItem;
  event: MouseEvent;
}

// Context of #left and #actions: let-mobile, true while the items are behind the menu button
export type HeaderNavActionsContext = { $implicit: boolean };

type Entry = {
  item: HeaderNavItem;
  id: string;
  label: string;
  children: Entry[];
  // The children, for m-menu
  menu: MenuItem[];
};

// Has this item under it, at any level
const holds = ({ children }: Entry, id: string): boolean =>
  children.some((child) => child.id === id || holds(child, id));

// Main navigation at the top of the page: the logo, what is next to it (e.g. a breadcrumb), the
// items, and the actions at the end.
// <m-header-nav [items]="items" [(active)]="page">
//   <ng-template #logo><img src="logo.svg" alt="My app" /></ng-template>
//   <ng-template #left let-mobile>...</ng-template>
//   <ng-template #actions let-mobile>...</ng-template>
// </m-header-nav>
// On mobile, the items are in a drawer, opened by a button before the logo.
// Links are plain <a href>: for the Angular router, call event.preventDefault() in (itemClick)
// and navigate.
@Component({
  selector: 'm-header-nav',
  imports: [
    NgTemplateOutlet,
    UiTranslatePipe,
    ButtonComponent,
    DrawerComponent,
    MenuComponent,
    MenuTriggerDirective,
  ],
  templateUrl: './header-nav.component.html',
  styleUrls: ['../../shared/base.scss', './header-nav.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.menu-open]': 'menuOpen()' },
})
export class HeaderNavComponent {
  readonly items = input<readonly HeaderNavItem[]>([]);
  // Id of the current item
  readonly active = model('');
  // "Main navigation" in the current language by default
  readonly ariaLabel = input('');
  // An item was clicked: event.preventDefault() to navigate with the router instead
  readonly itemClick = output<HeaderNavItemClick>();

  protected readonly logoTpl = contentChild<TemplateRef<unknown>>('logo');
  protected readonly leftTpl = contentChild<TemplateRef<HeaderNavActionsContext>>('left');
  protected readonly actionsTpl = contentChild<TemplateRef<HeaderNavActionsContext>>('actions');
  private readonly drawer = viewChild(DrawerComponent);
  private readonly language = inject(LanguageService);

  protected readonly mobile = injectIsMobile();
  // Closed again when the screen gets wider or narrower
  protected readonly menuOpen = linkedSignal({ source: this.mobile, computation: () => false });

  protected readonly navLabel = computed(
    () => this.ariaLabel() || this.language.t('headerNav.label'),
  );
  protected readonly entries = computed(() => this.toEntries(this.items()));

  // Ids of the open items of the drawer. The ones around the current item open by themselves
  private readonly opened = linkedSignal<{ all: Entry[]; active: string }, ReadonlySet<string>>({
    source: () => ({ all: this.entries(), active: this.active() }),
    computation: ({ all, active }, previous) => {
      const ids = new Set(previous?.value);
      const open = (entries: Entry[]) => {
        for (const entry of entries.filter((other) => holds(other, active))) {
          ids.add(entry.id);
          open(entry.children);
        }
      };
      open(all);
      return ids;
    },
  });

  protected isOpen({ id }: Entry) {
    return this.opened().has(id);
  }

  // Closed, an item stands for the current one under it
  protected holdsActive(entry: Entry) {
    return holds(entry, this.active());
  }

  protected toggleItem({ id }: Entry) {
    this.opened.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  protected pick({ item, id }: Entry, event: MouseEvent) {
    this.itemClick.emit({ item, event });
    this.drawer()?.close();
    // Ctrl+click and co. open the link elsewhere: this page stays the current one
    const elsewhere = event.ctrlKey || event.metaKey || event.shiftKey || item.target === '_blank';
    if (!item.href || !elsewhere) this.active.set(id);
  }

  private toEntries(items: readonly HeaderNavItem[]): Entry[] {
    return items.map((item) => {
      const children = this.toEntries(item.items ?? []);
      return {
        item,
        id: item.id ?? item.href ?? item.label,
        label: this.language.t(item.label),
        children,
        menu: children.map((child) => this.toMenuItem(child)),
      };
    });
  }

  private toMenuItem(entry: Entry): MenuItem {
    const { label, icon, href, target, disabled } = entry.item;
    return {
      label,
      icon,
      href,
      target,
      disabled,
      items: entry.menu,
      // The items of a menu are only picked with a click, also from the keyboard
      command: ({ event }) => this.pick(entry, event as MouseEvent),
    };
  }
}
