import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

export type TreeKey = string | number;

export interface TreeNode<T = unknown> {
  key: TreeKey;
  // Translation key or plain text
  label: string;
  // Icon classes, e.g. 'mi mi-folder-1'; expandedIcon replaces it while open
  icon?: string;
  expandedIcon?: string;
  children?: TreeNode<T>[];
  // Has children that are not loaded yet: (expand) tells the app to load them
  leaf?: boolean;
  disabled?: boolean;
  data?: T;
}

export type TreeSelectionMode = 'none' | 'single' | 'multiple' | 'checkbox';

// A node as drawn: the tree flattened to the shown rows
interface TreeRow<T> {
  node: TreeNode<T>;
  level: number;
  parent: TreeRow<T> | null;
  setSize: number;
  position: number;
}

let nextId = 0;

// Nested items to open and close: folders, categories, a menu. [(expandedKeys)] holds the open
// nodes; [(selection)] the selected ones, by key. selectionMode: 'single', 'multiple' (Ctrl / Shift
// click, Space), or 'checkbox' (a parent ticks all its children and shows a dash when only some are).
// Children loaded on demand: give the node leaf: false and no children, then add them on (expand).
// Keyboard: Tab reaches the tree, up / down move, right opens or goes to the first child, left closes
// or goes to the parent, Home / End, Enter or Space selects, * opens the siblings, letters jump.
// Custom row content: <ng-template #node let-node>.
@Component({
  selector: 'm-tree',
  imports: [NgTemplateOutlet, UiTranslatePipe],
  templateUrl: './tree.component.html',
  styleUrls: ['../../shared/base.scss', './tree.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeComponent<T = unknown> {
  readonly nodes = input<TreeNode<T>[]>([]);
  readonly selectionMode = input<TreeSelectionMode>('none');
  readonly selection = model<TreeKey[]>([]);
  readonly expandedKeys = model<TreeKey[]>([]);
  readonly ariaLabel = input('');
  // A node was opened: load its children here when they come from a server
  readonly expand = output<TreeNode<T>>();
  readonly collapse = output<TreeNode<T>>();
  // A node was picked with a click, Enter or Space
  readonly nodeSelect = output<TreeNode<T>>();

  readonly nodeTpl = contentChild<TemplateRef<{ $implicit: TreeNode<T> }>>('node');

  protected readonly id = `m-tree-${nextId++}`;
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);
  private language = inject(LanguageService);

  private readonly expanded = computed(() => new Set(this.expandedKeys()));
  private readonly selected = computed(() => new Set(this.selection()));

  // Rows shown: every root, and the children of the open nodes
  protected readonly rows = computed(() => {
    const rows: TreeRow<T>[] = [];
    const walk = (nodes: TreeNode<T>[], level: number, parent: TreeRow<T> | null) => {
      nodes.forEach((node, index) => {
        const row = { node, level, parent, setSize: nodes.length, position: index + 1 };
        rows.push(row);
        if (node.children?.length && this.expanded().has(node.key)) walk(node.children, level + 1, row);
      });
    };
    walk(this.nodes(), 1, null);
    return rows;
  });

  // Row that Tab reaches and the arrows move: kept while it is shown, else the first one
  protected readonly focusedKey = linkedSignal<TreeRow<T>[], TreeKey | null>({
    source: this.rows,
    computation: (rows, previous) => {
      const key = previous?.value;
      if (key !== undefined && key !== null && rows.some((row) => row.node.key === key)) return key;
      return rows.find((row) => this.selected().has(row.node.key))?.node.key ?? rows[0]?.node.key ?? null;
    },
  });

  // Letters typed quickly, for the type-to-jump
  private typed = '';
  private typedAt = 0;
  // Start of a Shift + click range (multiple)
  private anchorKey: TreeKey | null = null;

  hasChildren(node: TreeNode<T>): boolean {
    return !!node.children?.length || node.leaf === false;
  }

  isExpanded(node: TreeNode<T>): boolean {
    return this.expanded().has(node.key);
  }

  protected rowId(row: TreeRow<T>) {
    return `${this.id}-${row.node.key}`;
  }

  protected iconOf(node: TreeNode<T>) {
    return (this.isExpanded(node) && node.expandedIcon) || node.icon || '';
  }

  // Checkbox mode: 'checked', 'partial' or 'unchecked', from the leaves under the node
  protected checkState(node: TreeNode<T>): 'checked' | 'partial' | 'unchecked' {
    if (!node.children?.length) return this.selected().has(node.key) ? 'checked' : 'unchecked';
    const states = node.children.map((child) => this.checkState(child));
    if (states.every((state) => state === 'checked')) return 'checked';
    return states.some((state) => state !== 'unchecked') ? 'partial' : 'unchecked';
  }

  protected ariaSelected(node: TreeNode<T>): boolean | null {
    const mode = this.selectionMode();
    if (mode === 'none' || mode === 'checkbox') return null;
    return this.selected().has(node.key);
  }

  protected ariaChecked(node: TreeNode<T>): string | null {
    if (this.selectionMode() !== 'checkbox') return null;
    const state = this.checkState(node);
    return state === 'partial' ? 'mixed' : String(state === 'checked');
  }

  toggleExpanded(node: TreeNode<T>, open = !this.isExpanded(node)) {
    if (!this.hasChildren(node) || open === this.isExpanded(node)) return;
    const keys = this.expandedKeys();
    this.expandedKeys.set(open ? [...keys, node.key] : keys.filter((key) => key !== node.key));
    if (open) this.expand.emit(node);
    else this.collapse.emit(node);
  }

  protected onRowClick(row: TreeRow<T>, event: MouseEvent) {
    this.focusedKey.set(row.node.key);
    this.select(row, { toggle: event.ctrlKey || event.metaKey, range: event.shiftKey });
  }

  private select(row: TreeRow<T>, { toggle = false, range = false } = {}) {
    const node = row.node;
    if (node.disabled) return;
    const mode = this.selectionMode();
    if (mode === 'none') {
      this.toggleExpanded(node);
    } else if (mode === 'single') {
      this.selection.set([node.key]);
    } else if (mode === 'checkbox') {
      this.check(node, this.checkState(node) !== 'checked');
    } else if (range && this.anchorKey !== null) {
      const rows = this.rows();
      const from = rows.findIndex((r) => r.node.key === this.anchorKey);
      const to = rows.indexOf(row);
      const [start, end] = from < to ? [from, to] : [to, from];
      const keys = rows.slice(start, end + 1).filter((r) => !r.node.disabled).map((r) => r.node.key);
      this.selection.set([...new Set([...this.selection(), ...keys])]);
    } else if (toggle) {
      const keys = this.selection();
      this.selection.set(keys.includes(node.key) ? keys.filter((k) => k !== node.key) : [...keys, node.key]);
    } else {
      this.selection.set([node.key]);
    }
    if (!range) this.anchorKey = node.key;
    this.nodeSelect.emit(node);
  }

  // Ticks or unticks the node and everything under it; the parents follow from their leaves
  private check(node: TreeNode<T>, checked: boolean) {
    const keys = new Set(this.selection());
    const walk = (n: TreeNode<T>) => {
      if (!n.disabled) {
        if (checked) keys.add(n.key);
        else keys.delete(n.key);
      }
      n.children?.forEach(walk);
    };
    walk(node);
    // A parent is in the selection when all its children are
    const settle = (n: TreeNode<T>): boolean => {
      if (!n.children?.length) return keys.has(n.key);
      const all = n.children.map(settle).every(Boolean);
      if (all) keys.add(n.key);
      else keys.delete(n.key);
      return all;
    };
    this.nodes().forEach(settle);
    this.selection.set([...keys]);
  }

  protected onKeydown(event: KeyboardEvent) {
    const rows = this.rows();
    const index = rows.findIndex((row) => row.node.key === this.focusedKey());
    const row = rows[index];
    if (!row) return;
    const node = row.node;
    let target: TreeRow<T> | undefined;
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
        target = rows[rows.length - 1];
        break;
      case 'ArrowRight':
      case 'ArrowLeft': {
        const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
        const opens = (event.key === 'ArrowRight') !== rtl;
        if (opens) {
          if (!this.hasChildren(node)) break;
          if (!this.isExpanded(node)) this.toggleExpanded(node, true);
          else target = rows[index + 1];
        } else if (this.isExpanded(node)) {
          this.toggleExpanded(node, false);
        } else {
          target = row.parent ?? undefined;
        }
        break;
      }
      case 'Enter':
      case ' ':
        this.select(row, { toggle: event.key === ' ' && this.selectionMode() === 'multiple' });
        break;
      case '*':
        for (const sibling of row.parent?.node.children ?? this.nodes()) this.toggleExpanded(sibling, true);
        break;
      default:
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
        target = this.typeahead(event.key, index);
        if (!target) return;
    }
    event.preventDefault();
    if (target) this.focusRow(target);
  }

  // The next row, after the focused one, whose label starts with the letters typed
  private typeahead(key: string, from: number): TreeRow<T> | undefined {
    const now = Date.now();
    this.typed = (now - this.typedAt > 500 ? '' : this.typed) + key.toLocaleLowerCase();
    this.typedAt = now;
    const rows = this.rows();
    const start = this.typed.length > 1 ? from : from + 1;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[(start + i) % rows.length];
      if (this.language.t(row.node.label).toLocaleLowerCase().startsWith(this.typed)) return row;
    }
    return undefined;
  }

  private focusRow(row: TreeRow<T>) {
    this.focusedKey.set(row.node.key);
    afterNextRender(
      () => this.host.nativeElement.ownerDocument.getElementById(this.rowId(row))?.focus(),
      { injector: this.injector },
    );
  }
}
