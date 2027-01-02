import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { searchable } from '../../shared/text/searchable';
import { ButtonComponent } from '../button/button.component';
import { IconComponent } from '../icon/icon.component';
import { InputComponent } from '../input/input.component';
import { TooltipDirective } from '../tooltip/tooltip.component';

export interface SidebarItem {
  // Text or translation key
  label: string;
  // Icon classes, e.g. "mi mi-home-1". Without one, the collapsed sidebar shows the first letter
  icon?: string;
  // Color of the icon, any CSS color, e.g. "var(--m-green-500)"
  color?: string;
  // Makes it a link
  href?: string;
  target?: string;
  disabled?: boolean;
  // Items under this one, that opens and closes them instead of being a link
  items?: readonly SidebarItem[];
  // Value of [(active)] for this item, unique in the sidebar. Its href by default, or else its label
  id?: string;
  // Anything the app needs back in (itemClick), e.g. a route
  data?: unknown;
}

export interface SidebarItemClick {
  item: SidebarItem;
  event: MouseEvent;
}

// Context of the footer: let-collapsed, true while only the icons are shown
export type SidebarFooterContext = { $implicit: boolean };

type Entry = { item: SidebarItem; id: string; label: string; letter: string; children: Entry[] };

// Has this item under it, at any level
const holds = ({ children }: Entry, id: string): boolean =>
  children.some((child) => child.id === id || holds(child, id));

function toggled(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids);
  if (!next.delete(id)) next.add(id);
  return next;
}

// Main menu on the side of the page: a header with the logo and the button that collapses it, a
// search field, the items, and a footer.
// <m-sidebar [items]="items" [(active)]="page" [(collapsed)]="collapsed">
//   <ng-template #logo><img src="logo.svg" alt="My app" /></ng-template>
//   <ng-template #footer let-collapsed>...</ng-template>
// </m-sidebar>
// Collapsed, it only keeps the icons, and the mouse opens it over the page: not from the header,
// and not with [expandOnHover]="false".
// Links are plain <a href>: for the Angular router, call event.preventDefault() in (itemClick)
// and navigate.
@Component({
  selector: 'm-sidebar',
  imports: [
    NgTemplateOutlet,
    UiTranslatePipe,
    ButtonComponent,
    IconComponent,
    InputComponent,
    TooltipDirective,
  ],
  templateUrl: './sidebar.component.html',
  styleUrls: ['../../shared/base.scss', './sidebar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.collapsed]': 'isCollapsed()', '[class.icon-tile]': 'iconTile()' },
})
export class SidebarComponent {
  readonly items = input<readonly SidebarItem[]>([]);
  // Current item: its id, or else its href or label
  readonly active = model('');
  // Only the icons: also [(collapsed)]
  readonly collapsed = input(false, { transform: booleanAttribute });
  readonly collapsedChange = output<boolean>();
  // Collapsed, the mouse opens it over the page, except from the header
  readonly expandOnHover = input(true, { transform: booleanAttribute });
  // The icons are small m-icon, on a square tinted with the color of the item
  readonly iconTile = input(false, { transform: booleanAttribute });
  readonly showSearch = input(true, { transform: booleanAttribute });
  // Text of the search field, that filters the items
  readonly search = model('');
  // "Search..." in the current language by default
  readonly searchPlaceholder = input('');
  // "Main menu" in the current language by default
  readonly ariaLabel = input('');
  // An item was clicked: event.preventDefault() to navigate with the router instead
  readonly itemClick = output<SidebarItemClick>();

  protected readonly logoTpl = contentChild<TemplateRef<unknown>>('logo');
  protected readonly footerTpl = contentChild<TemplateRef<SidebarFooterContext>>('footer');
  private readonly field = viewChild(InputComponent);
  private readonly language = inject(LanguageService);
  private readonly injector = inject(Injector);

  // Follows [collapsed], then the clicks
  protected readonly isCollapsed = linkedSignal(() => this.collapsed());
  protected readonly hovered = signal(false);
  // The mouse can leave while the search field is used
  protected readonly typing = signal(false);
  // Only the icons are on the screen: collapsed, and not opened by the mouse
  protected readonly compact = computed(
    () => this.isCollapsed() && !(this.expandOnHover() && (this.hovered() || this.typing())),
  );

  protected readonly searchLabel = computed(
    () => this.searchPlaceholder() || this.language.t('common.search'),
  );

  private readonly all = computed(() => this.toEntries(this.items()));

  // Ids of the open items. The ones around the current item open by themselves
  private readonly opened = linkedSignal<{ all: Entry[]; active: string }, ReadonlySet<string>>({
    source: () => ({ all: this.all(), active: this.active() }),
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
  // A search opens everything it finds: ids of the items closed since then
  private readonly closed = linkedSignal<string, ReadonlySet<string>>({
    source: this.search,
    computation: () => new Set(),
  });

  // Without the search field on the screen, nothing would tell why items are missing
  private readonly filter = computed(() =>
    this.compact() || !this.showSearch() ? '' : searchable(this.search().trim()),
  );

  protected readonly entries = computed(() => {
    const filter = this.filter();
    if (!filter) return this.all();
    // An item found keeps all the ones under it, and the ones above it
    const find = (entries: Entry[]): Entry[] =>
      entries.flatMap((entry) => {
        if (searchable(entry.label).includes(filter)) return [entry];
        const children = find(entry.children);
        return children.length ? [{ ...entry, children }] : [];
      });
    return find(this.all());
  });

  toggle() {
    this.setCollapsed(!this.isCollapsed());
    // Closes now, even with the mouse still over it
    if (this.isCollapsed()) this.hovered.set(false);
  }

  // The header doesn't open it, but keeps it open once the mouse comes from below
  protected onOver(event: PointerEvent, header: HTMLElement) {
    if (event.pointerType === 'touch' || header.contains(event.target as Node)) return;
    this.hovered.set(true);
  }

  protected openSearch() {
    this.setCollapsed(false);
    afterNextRender(() => this.field()?.focus(), { injector: this.injector });
  }

  protected isOpen({ id }: Entry) {
    if (this.compact()) return false;
    return this.filter() ? !this.closed().has(id) : this.opened().has(id);
  }

  // Closed, it stands for the current item under it
  protected isActive(entry: Entry) {
    return entry.id === this.active() || (!this.isOpen(entry) && holds(entry, this.active()));
  }

  protected onClick(entry: Entry, event: MouseEvent) {
    const { item, id } = entry;
    if (entry.children.length) {
      this.toggleItem(id);
      return;
    }
    this.itemClick.emit({ item, event });
    // Ctrl+click and co. open the link elsewhere: this page stays the current one
    const elsewhere = event.ctrlKey || event.metaKey || event.shiftKey || item.target === '_blank';
    if (!item.href || !elsewhere) this.active.set(id);
  }

  private toggleItem(id: string) {
    if (this.compact()) {
      // No room for the items under it
      this.setCollapsed(false);
      this.opened.update((ids) => new Set(ids).add(id));
    } else if (this.filter()) {
      this.closed.update((ids) => toggled(ids, id));
    } else {
      this.opened.update((ids) => toggled(ids, id));
    }
  }

  private toEntries(items: readonly SidebarItem[]): Entry[] {
    return items.map((item) => {
      const label = this.language.t(item.label);
      const letter = ([...label.trim()][0] ?? '').toUpperCase();
      const id = item.id ?? item.href ?? item.label;
      return { item, id, label, letter, children: this.toEntries(item.items ?? []) };
    });
  }

  private setCollapsed(collapsed: boolean) {
    this.isCollapsed.set(collapsed);
    this.collapsedChange.emit(collapsed);
  }
}
