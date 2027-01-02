import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  type TemplateRef,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { searchable } from '../../shared/text/searchable';
import { EmptyComponent } from '../empty/empty.component';
import { columnFormatter } from '../table/table-format';
import { readField, sortRows, type TableSort, tagLabels } from '../table/table-query';
import {
  TableCellDirective,
  type TableCells,
  type TableColumn,
  type TableTag,
} from '../table/table.component';
import { TagComponent } from '../tag/tag.component';
import { treeCheckState, toggleTreeCheck } from '../tree/tree-nodes';
import type { TreeKey, TreeSelectionMode } from '../tree/tree.component';

export interface TreeTableNode<T = any> {
  key: TreeKey;
  // What the columns read, as a row of m-table
  data: T;
  children?: TreeTableNode<T>[];
  // false: has children that are not loaded yet. (expand) tells the app to load them
  leaf?: boolean;
  disabled?: boolean;
}

type Cell = { value: unknown; empty: boolean; text: string; tags: TableTag[] };

type Row = {
  node: TreeTableNode;
  level: number;
  parent: Row | null;
  position: number;
  setSize: number;
  cells: Cell[];
};

// Table whose rows open on other rows: files, accounts, tasks. [config] is the one of m-table, and the
// arrows are in its first column. [(sort)] orders the rows inside each parent, and [search] keeps the
// rows found with their parents. [(selection)] holds keys, as in m-tree.
// Custom cells as in m-table: <ng-template mTableCell="name" let-value let-row="row">.
// Keyboard: Tab reaches the rows, up / down move, right opens or goes to the first child, left closes
// or goes to the parent, Home / End, Enter or Space selects.
@Component({
  selector: 'm-tree-table',
  imports: [NgTemplateOutlet, UiTranslatePipe, EmptyComponent, TagComponent],
  templateUrl: './tree-table.component.html',
  styleUrls: ['../../shared/base.scss', './tree-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeTableComponent {
  // Columns of m-table: field, title, type, align, width, sortable, compare
  readonly config = input.required<TableColumn[]>();
  readonly nodes = input<TreeTableNode[]>([]);
  // Templates by field, when they can't be inside
  readonly cells = input<TableCells>({});
  readonly expandedKeys = model<TreeKey[]>([]);
  readonly selectionMode = input<TreeSelectionMode>('none');
  readonly selection = model<TreeKey[]>([]);
  readonly sort = model<TableSort[]>([]);
  readonly search = input('');
  readonly striped = input(false, { transform: booleanAttribute });
  // Highest the table gets: its rows scroll under the header
  readonly scrollHeight = input('');
  readonly ariaLabel = input('');
  readonly emptyTitle = input('common.noResults');
  readonly emptyIcon = input('mi mi-search-1');
  // Locale of the numbers and dates, the app's language by default
  readonly locale = input('');
  readonly expand = output<TreeTableNode>();
  readonly collapse = output<TreeTableNode>();
  // A row was picked with a click, Enter or Space
  readonly nodeSelect = output<TreeTableNode>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly language = inject(LanguageService);
  private readonly translate = (key: string) => this.language.t(key);
  private readonly customCells = contentChildren(TableCellDirective);
  protected readonly templates = computed(
    () =>
      new Map<string, TemplateRef<any> | null | undefined>([
        ...Object.entries(this.cells()),
        ...this.customCells().map((cell) => [cell.mTableCell(), cell.template] as const),
      ]),
  );

  private readonly usedLocale = computed(() => this.locale() || this.language.current());
  private readonly formatters = computed(() =>
    this.config().map((column) => columnFormatter(column, this.usedLocale())),
  );
  private readonly selected = computed(() => new Set(this.selection()));

  // Nodes kept by the search, and the ones it opens. Null without one
  private readonly found = computed(() => {
    const words = searchable(this.search()).split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    const shown = new Set<TreeKey>();
    const parents = new Set<TreeKey>();
    const walk = (node: TreeTableNode, under: boolean): boolean => {
      const text = searchable(
        this.cellsOf(node)
          .map(({ text, tags }) => [text, ...tags.map(({ label }) => label)].join(' '))
          .join('\n'),
      );
      const matches = words.every((word) => text.includes(word));
      let inside = false;
      for (const child of node.children ?? []) inside = walk(child, under || matches) || inside;
      if (inside) parents.add(node.key);
      if (matches || inside || under) shown.add(node.key);
      return matches || inside;
    };
    for (const node of this.nodes()) walk(node, false);
    return { shown, parents };
  });
  // Opened by the search, then closed by the user: until the next search
  private readonly closedKeys = linkedSignal<string, ReadonlySet<TreeKey>>({
    source: this.search,
    computation: () => new Set(),
  });
  private readonly expanded = computed(() => {
    const keys = new Set(this.expandedKeys());
    for (const key of this.found()?.parents ?? []) if (!this.closedKeys().has(key)) keys.add(key);
    return keys;
  });

  // The tree flattened to the rows shown
  protected readonly rows = computed((): Row[] => {
    const rows: Row[] = [];
    const found = this.found();
    const walk = (all: TreeTableNode[], level: number, parent: Row | null) => {
      const kept = found ? all.filter(({ key }) => found.shown.has(key)) : all;
      const sorted = sortRows(
        kept.map((node) => ({ row: node.data, node })),
        this.sort(),
        this.config(),
        this.usedLocale(),
        this.translate,
      );
      sorted.forEach(({ node }, i) => {
        const row: Row = {
          node,
          level,
          parent,
          position: i + 1,
          setSize: sorted.length,
          cells: this.cellsOf(node),
        };
        rows.push(row);
        if (node.children?.length && this.expanded().has(node.key)) {
          walk(node.children, level + 1, row);
        }
      });
    };
    walk(this.nodes(), 1, null);
    return rows;
  });

  // Row that Tab reaches: kept while it is shown, else the first one
  protected readonly focusedKey = linkedSignal<Row[], TreeKey | null>({
    source: this.rows,
    computation: (rows, previous) => {
      const key = previous?.value;
      if (rows.some(({ node }) => node.key === key)) return key!;
      return (
        rows.find(({ node }) => this.selected().has(node.key))?.node.key ??
        rows[0]?.node.key ??
        null
      );
    },
  });

  private cellsOf({ data }: TreeTableNode): Cell[] {
    return this.config().map((column, i) => {
      const value = readField(data, column.field);
      if (value === null || value === undefined || value === '') {
        return { value, empty: true, text: '', tags: [] };
      }
      if (column.type === 'tag') {
        const values = Array.isArray(value) ? value : [value];
        const tags = tagLabels(value, column, this.translate).map((label, place) => ({
          ...column.tags?.[String(values[place])],
          label,
        }));
        return { value, empty: !tags.length, text: '', tags };
      }
      const format = this.formatters()[i];
      return { value, empty: false, text: format ? format(value) : String(value), tags: [] };
    });
  }

  protected alignOf({ align, type }: TableColumn): string {
    return align ?? (type === 'number' || type === 'currency' ? 'right' : 'left');
  }

  protected altOf(node: TreeTableNode, column: TableColumn): string {
    const field = column.type === 'image' ? column.altField : undefined;
    return field ? String(readField(node.data, field) ?? '') : '';
  }

  protected sortOf({ field }: TableColumn): 'asc' | 'desc' | null {
    return this.sort().find((sort) => sort.field === field)?.direction ?? null;
  }

  // Up, down, then none
  protected toggleSort(column: TableColumn) {
    const before = this.sortOf(column);
    this.sort.set(
      before === 'desc' ? [] : [{ field: column.field, direction: before ? 'desc' : 'asc' }],
    );
  }

  protected hasChildren(node: TreeTableNode): boolean {
    return !!node.children?.length || node.leaf === false;
  }

  protected isExpanded({ key }: TreeTableNode): boolean {
    return this.expanded().has(key);
  }

  toggleExpanded(node: TreeTableNode, open = !this.isExpanded(node)) {
    if (!this.hasChildren(node) || open === this.isExpanded(node)) return;
    if (this.found()?.parents.has(node.key)) {
      const closed = new Set(this.closedKeys());
      if (open) closed.delete(node.key);
      else closed.add(node.key);
      this.closedKeys.set(closed);
    }
    const keys = this.expandedKeys();
    if (open && !this.isExpanded(node)) this.expandedKeys.set([...keys, node.key]);
    if (!open && keys.includes(node.key)) {
      this.expandedKeys.set(keys.filter((key) => key !== node.key));
    }
    if (open) this.expand.emit(node);
    else this.collapse.emit(node);
  }

  protected checkState(node: TreeTableNode) {
    return treeCheckState(node, this.selected());
  }

  protected ariaSelected(node: TreeTableNode): boolean | null {
    if (this.selectionMode() === 'none') return null;
    if (this.selectionMode() === 'checkbox') return this.checkState(node) === 'checked';
    return this.selected().has(node.key);
  }

  protected onClick(row: Row, event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (target.closest('button, a, input, select, textarea, label, [role="button"]')) return;
    this.focusedKey.set(row.node.key);
    this.select(row, event.ctrlKey || event.metaKey);
  }

  private select({ node }: Row, toggle: boolean) {
    if (node.disabled) return;
    const keys = this.selection();
    switch (this.selectionMode()) {
      case 'none':
        return;
      case 'checkbox': {
        const found = this.found();
        const isShown = found ? ({ key }: { key: TreeKey }) => found.shown.has(key) : null;
        this.selection.set(toggleTreeCheck(this.nodes(), node, keys, isShown));
        break;
      }
      case 'multiple':
        if (!toggle) this.selection.set([node.key]);
        else if (keys.includes(node.key)) this.selection.set(keys.filter((k) => k !== node.key));
        else this.selection.set([...keys, node.key]);
        break;
      default:
        this.selection.set([node.key]);
    }
    this.nodeSelect.emit(node);
  }

  protected onKeydown(event: KeyboardEvent, { node: { key } }: Row) {
    // Not from what is inside the row
    if (event.target !== event.currentTarget || event.altKey) return;
    const rows = this.rows();
    // By key: the row of the template is an old one when a key comes before the next render
    const index = rows.findIndex(({ node }) => node.key === key);
    const row = rows[index];
    if (!row) return;
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    let target: Row | null | undefined;
    switch (event.key) {
      case 'ArrowDown':
        target = rows[index + 1];
        break;
      case 'ArrowUp':
        target = rows[index - 1];
        break;
      case 'Home':
        target = rows[0];
        break;
      case 'End':
        target = rows.at(-1);
        break;
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        if (!this.hasChildren(row.node)) break;
        if (!this.isExpanded(row.node)) this.toggleExpanded(row.node, true);
        else if (rows[index + 1]?.parent === row) target = rows[index + 1];
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        if (this.isExpanded(row.node) && this.hasChildren(row.node)) {
          this.toggleExpanded(row.node, false);
        } else target = row.parent;
        break;
      case 'Enter':
      case ' ':
        if (this.selectionMode() === 'none') this.toggleExpanded(row.node);
        else this.select(row, event.key === ' ');
        break;
      default:
        return;
    }
    event.preventDefault();
    if (!target) return;
    this.focusedKey.set(target.node.key);
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>('tbody tr[tabindex="0"]')?.focus(),
      { injector: this.injector },
    );
  }
}
