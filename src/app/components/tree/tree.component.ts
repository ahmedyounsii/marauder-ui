import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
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
import { searchable } from '../../shared/text/searchable';
import {
  moveTreeNode,
  settleTreeChecks,
  treeCheckState,
  toggleTreeCheck,
  treePath,
} from './tree-nodes';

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

// A node went from a parent to another, or to another place of the same one. Null: the top of the tree.
// index: its place among the children of the new parent. nodes: the whole tree, in a new array
export type TreeNodeMove<T = unknown> = {
  node: TreeNode<T>;
  from: TreeNode<T> | null;
  to: TreeNode<T> | null;
  index: number;
  nodes: TreeNode<T>[];
};

export type TreeSelectionMode = 'none' | 'single' | 'multiple' | 'checkbox';

// A node as drawn: the tree flattened to the shown rows
interface TreeRow<T> {
  node: TreeNode<T>;
  level: number;
  parent: TreeRow<T> | null;
  setSize: number;
  position: number;
}

// Where the dragged node would go, and the line that shows it
type TreeDrop<T> = {
  row: TreeRow<T>;
  place: 'before' | 'after' | 'inside';
  parent: TreeNode<T> | null;
  index: number;
};

// A press becomes a drag after this distance (px), so that a click stays a click
const DRAG_START = 5;
// A finger holds the node first (ms): one that moves before scrolls
const TOUCH_DELAY = 300;
// A closed node opens under the dragged one after this time (ms)
const OPEN_DELAY = 600;
// Dragging at this distance (px) of an edge scrolls, by this much on each frame
const SCROLL_EDGE = 32;
const SCROLL_STEP = 6;

let nextId = 0;

// Nested items to open and close: folders, categories, a menu. [(expandedKeys)] holds the open
// nodes; [(selection)] the selected ones, by key. selectionMode: 'single', 'multiple' (Ctrl / Shift
// click, Space), or 'checkbox' (a parent ticks all its children and shows a dash when only some are).
// Children loaded on demand: give the node leaf: false and no children, then add them on (expand).
// Keyboard: Tab reaches the tree, up / down move, right opens or goes to the first child, left closes
// or goes to the parent, Home / End, Enter or Space selects, * opens the siblings, letters jump.
// [filter] adds a search field: it keeps the nodes found, with their parents and what is under them.
// [reorderable]: the nodes move by drag and drop, or with Alt and the arrows (up and down among their
// siblings, right into the one above, left out of their parent). See (nodeMove).
// Custom row content: <ng-template #node let-node>.
@Component({
  selector: 'm-tree',
  imports: [NgTemplateOutlet, UiTranslatePipe],
  templateUrl: './tree.component.html',
  styleUrls: ['../../shared/base.scss', './tree.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.dragging]': '!!dragged()',
  },
})
export class TreeComponent<T = unknown> {
  // Two-way with [reorderable]: gets a new array when a node moves
  readonly nodes = model<TreeNode<T>[]>([]);
  readonly selectionMode = input<TreeSelectionMode>('none');
  readonly selection = model<TreeKey[]>([]);
  readonly expandedKeys = model<TreeKey[]>([]);
  readonly ariaLabel = input('');
  // Search field above the tree
  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterPlaceholder = input('common.search');
  // What is searched, also from a field of the page
  readonly filterText = model('');
  readonly reorderable = input(false, { transform: booleanAttribute });
  // Says no to some places. parent: null for the top. Without it, a node goes anywhere but inside a
  // disabled one, one with leaf: true, or one whose children are not loaded
  readonly canDrop = input<
    ((node: TreeNode<T>, parent: TreeNode<T> | null, index: number) => boolean) | null
  >(null);
  readonly nodeMove = output<TreeNodeMove<T>>();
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

  private readonly expanded = computed(() => {
    const keys = new Set(this.expandedKeys());
    const closed = this.closedKeys();
    for (const key of this.found()?.parents ?? []) if (!closed.has(key)) keys.add(key);
    return keys;
  });
  private readonly selected = computed(() => new Set(this.selection()));

  // Nodes kept by the filter, and the ones opened to show what is found. Null without a search
  protected readonly found = computed(() => {
    const text = searchable(this.filterText().trim());
    if (!text) return null;
    const shown = new Set<TreeKey>();
    const parents = new Set<TreeKey>();
    let count = 0;
    const walk = (node: TreeNode<T>, under: boolean): boolean => {
      const matches = searchable(this.language.t(node.label)).includes(text);
      if (matches) count++;
      let inside = false;
      for (const child of node.children ?? []) inside = walk(child, under || matches) || inside;
      if (inside) parents.add(node.key);
      if (matches || inside || under) shown.add(node.key);
      return matches || inside;
    };
    for (const node of this.nodes()) walk(node, false);
    return { shown, parents, count };
  });
  // Opened by the search, then closed by the user: until the next search
  private readonly closedKeys = linkedSignal<string, ReadonlySet<TreeKey>>({
    source: this.filterText,
    computation: () => new Set(),
  });

  private isFound(node: { key: TreeKey }): boolean {
    return this.found()?.shown.has(node.key) ?? true;
  }

  // Rows shown: every root, and the children of the open nodes
  protected readonly rows = computed(() => {
    const rows: TreeRow<T>[] = [];
    const walk = (all: TreeNode<T>[], level: number, parent: TreeRow<T> | null) => {
      const nodes = all.filter((node) => this.isFound(node));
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
    return treeCheckState(node, this.selected());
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
    if (this.found()?.parents.has(node.key)) {
      const closed = new Set(this.closedKeys());
      if (open) closed.delete(node.key);
      else closed.add(node.key);
      this.closedKeys.set(closed);
    }
    if (open && !this.isExpanded(node)) this.expandedKeys.set([...keys, node.key]);
    if (!open && keys.includes(node.key)) {
      this.expandedKeys.set(keys.filter((key) => key !== node.key));
    }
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
      const isShown = this.found() ? (other: { key: TreeKey }) => this.isFound(other) : null;
      this.selection.set(toggleTreeCheck(this.nodes(), node, this.selection(), isShown));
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

  // ---- Filter

  protected onFilter(event: Event) {
    this.filterText.set((event.target as HTMLInputElement).value);
  }

  protected onFilterKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && this.filterText()) {
      // Only the search, not the panel around the tree
      event.preventDefault();
      event.stopPropagation();
      this.filterText.set('');
    } else if (event.key === 'ArrowDown') {
      const row = this.rows().find(({ node }) => node.key === this.focusedKey());
      if (!row) return;
      event.preventDefault();
      this.focusRow(row);
    }
  }

  // ---- Move

  protected readonly dragged = signal<TreeNode<T> | null>(null);
  protected readonly drop = signal<TreeDrop<T> | null>(null);
  // Last move, read by the screen readers
  protected readonly lastMoved = signal('');
  // Removes the listeners of the current press
  private endGesture?: () => void;
  // Not while filtering: the places between the nodes shown are not the real ones
  protected readonly canMove = computed(() => this.reorderable() && !this.found());

  constructor() {
    const host = this.host.nativeElement;
    // The finger drags instead of scrolling. Always there: added during a touch, it can be too late
    const keepStill = (event: Event) => {
      if (this.dragged()) event.preventDefault();
    };
    host.addEventListener('touchmove', keepStill, { passive: false });
    // Long press
    host.addEventListener('contextmenu', keepStill);
    inject(DestroyRef).onDestroy(() => this.endGesture?.());
  }

  private childrenOf(parent: TreeNode<T> | null): TreeNode<T>[] {
    return parent ? (parent.children ?? []) : this.nodes();
  }

  private accepts(node: TreeNode<T>, parent: TreeNode<T> | null, index: number): boolean {
    if (parent) {
      if (parent.disabled || parent.leaf === true) return false;
      if (parent.leaf === false && !parent.children) return false;
      if (treePath([node], parent.key)) return false;
    }
    return this.canDrop()?.(node, parent, index) ?? true;
  }

  // index: place among the children, without the node itself
  private moveTo(node: TreeNode<T>, parent: TreeNode<T> | null, index: number) {
    const from = treePath(this.nodes(), node.key)?.at(-2) ?? null;
    if (from?.key === parent?.key && this.childrenOf(parent).indexOf(node) === index) return;
    const nodes = moveTreeNode(this.nodes(), node.key, parent?.key ?? null, index);
    this.nodes.set(nodes);
    if (parent && !this.expandedKeys().includes(parent.key)) {
      this.expandedKeys.set([...this.expandedKeys(), parent.key]);
    }
    if (this.selectionMode() === 'checkbox') {
      const keys = settleTreeChecks(nodes, new Set(this.selection()));
      if (keys.join() !== this.selection().join()) this.selection.set(keys);
    }
    const path = treePath(nodes, node.key)!;
    const to = path.at(-2) ?? null;
    this.lastMoved.set(
      this.language.t('tree.moved', {
        name: this.language.t(node.label),
        position: index + 1,
        total: this.childrenOf(to).length,
        level: path.length,
      }),
    );
    this.nodeMove.emit({ node, from, to, index, nodes });
    const row = this.rows().find((other) => other.node.key === node.key);
    if (row) this.focusRow(row);
  }

  // True when the key was for a move, even one that is not possible
  private moveByKey(key: string, { node, parent }: TreeRow<T>): boolean {
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const siblings = this.childrenOf(parent?.node ?? null);
    const index = siblings.indexOf(node);
    let to = parent?.node ?? null;
    let place: number;
    if (key === 'ArrowUp') place = index - 1;
    else if (key === 'ArrowDown') place = index + 1;
    else if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) {
      if (!index) return true;
      to = siblings[index - 1];
      place = to.children?.length ?? 0;
    } else if (key === (rtl ? 'ArrowRight' : 'ArrowLeft')) {
      if (!parent) return true;
      to = parent.parent?.node ?? null;
      place = this.childrenOf(to).indexOf(parent.node) + 1;
    } else return false;
    const count = this.childrenOf(to).length - (to === (parent?.node ?? null) ? 1 : 0);
    if (!node.disabled && place >= 0 && place <= count && this.accepts(node, to, place)) {
      this.moveTo(node, to, place);
    }
    return true;
  }

  protected startDrag(event: PointerEvent, { node }: TreeRow<T>) {
    if (!this.canMove() || node.disabled || event.button || !event.isPrimary) return;
    this.endGesture?.();
    const host = this.host.nativeElement;
    const page = host.ownerDocument;
    const byTouch = event.pointerType === 'touch';
    const listeners = new AbortController();
    const options = { signal: listeners.signal, capture: true };
    let point = event;
    let frame = 0;
    let hold: ReturnType<typeof setTimeout> | undefined;
    let opening: { key: TreeKey; timer: ReturnType<typeof setTimeout> } | undefined;

    const update = () => {
      const drop = this.dropAt(node, point);
      this.drop.set(drop);
      const closed = drop?.place === 'inside' && !this.isExpanded(drop.row.node) && drop.row.node;
      if (opening && (!closed || opening.key !== closed.key)) {
        clearTimeout(opening.timer);
        opening = undefined;
      }
      if (closed && !opening && this.hasChildren(closed)) {
        const timer = setTimeout(() => this.toggleExpanded(closed, true), OPEN_DELAY);
        opening = { key: closed.key, timer };
      }
    };
    // On every frame rather than on every move: near an edge, the tree scrolls under a still pointer
    const follow = () => {
      if (!this.dragged()) return;
      this.scrollNear(point);
      update();
      frame = requestAnimationFrame(follow);
    };
    const begin = () => {
      // On the component, that stays while the rows move: the click that follows is not on a row
      host.setPointerCapture(event.pointerId);
      this.dragged.set(node);
      follow();
    };
    const end = () => {
      listeners.abort();
      clearTimeout(hold);
      clearTimeout(opening?.timer);
      cancelAnimationFrame(frame);
      this.dragged.set(null);
      this.drop.set(null);
      this.endGesture = undefined;
    };
    this.endGesture = end;
    if (byTouch) hold = setTimeout(begin, TOUCH_DELAY);

    page.addEventListener(
      'pointermove',
      (move) => {
        if (move.pointerId !== event.pointerId) return;
        point = move;
        const distance = Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY);
        if (this.dragged() || distance < DRAG_START) return;
        if (byTouch) end();
        else begin();
      },
      options,
    );
    page.addEventListener(
      'pointerup',
      (up) => {
        if (up.pointerId !== event.pointerId) return;
        const drop = this.dragged() && this.dropAt(node, up);
        end();
        if (drop) this.moveTo(node, drop.parent, drop.index);
      },
      options,
    );
    page.addEventListener(
      'pointercancel',
      (cancel) => {
        if (cancel.pointerId === event.pointerId) end();
      },
      options,
    );
    page.addEventListener(
      'keydown',
      (key) => {
        if (key.key !== 'Escape' || !this.dragged()) return;
        // Only the drag, not the dialog around the tree
        key.preventDefault();
        key.stopPropagation();
        end();
      },
      options,
    );
    page.addEventListener('selectstart', (select) => select.preventDefault(), options);
    page.addEventListener('dragstart', (native) => native.preventDefault(), options);
  }

  // Before, inside or after the row under the pointer
  private dropAt(node: TreeNode<T>, { clientY }: PointerEvent): TreeDrop<T> | null {
    const rows = this.rows();
    const elements = this.host.nativeElement.querySelectorAll<HTMLElement>(':scope > .tree > .row');
    if (!elements.length || elements.length !== rows.length) return null;
    const boxes = Array.from(elements, (element) => element.getBoundingClientRect());
    let index = boxes.findIndex(({ bottom }) => clientY < bottom);
    if (index < 0) index = boxes.length - 1;
    const row = rows[index];
    const part = (clientY - boxes[index].top) / (boxes[index].height || 1);

    const parent = row.parent?.node ?? null;
    const siblings = this.childrenOf(parent).filter((other) => other.key !== node.key);
    const place = siblings.findIndex(({ key }) => key === row.node.key);
    const inside = (at: number): TreeDrop<T> => ({ row, place: 'inside', parent: row.node, index: at });
    const before: TreeDrop<T> = { row, place: 'before', parent, index: place };
    // Under an open node comes its first child
    const open = this.isExpanded(row.node) && !!row.node.children?.length;
    const after: TreeDrop<T> = open ? inside(0) : { row, place: 'after', parent, index: place + 1 };
    const last = (row.node.children ?? []).filter(({ key }) => key !== node.key).length;

    const wanted =
      part < 0.25
        ? [before, inside(last)]
        : part > 0.75
          ? [after, inside(last)]
          : [inside(last), part < 0.5 ? before : after];
    if (row.node.key === node.key) return null;
    return wanted.find((drop) => this.accepts(node, drop.parent, drop.index)) ?? null;
  }

  // Scrolls what is around the tree when the pointer is near its edge
  private scrollNear({ clientY }: PointerEvent) {
    const page = this.host.nativeElement.ownerDocument;
    const root = page.scrollingElement ?? page.documentElement;
    let area: Element = this.host.nativeElement;
    while (
      area !== root &&
      !(
        area.scrollHeight > area.clientHeight &&
        /auto|scroll/.test(getComputedStyle(area).overflowY)
      )
    ) {
      area = area.parentElement ?? root;
    }
    const box = area.getBoundingClientRect();
    const top = area === root ? 0 : Math.max(0, box.top);
    const height = page.documentElement.clientHeight;
    const bottom = area === root ? height : Math.min(height, box.bottom);
    if (clientY < top + SCROLL_EDGE) area.scrollTop -= SCROLL_STEP;
    else if (clientY > bottom - SCROLL_EDGE) area.scrollTop += SCROLL_STEP;
  }

  protected onKeydown(event: KeyboardEvent) {
    const rows = this.rows();
    const index = rows.findIndex((row) => row.node.key === this.focusedKey());
    const row = rows[index];
    if (!row) return;
    const node = row.node;
    if (event.altKey && this.canMove() && this.moveByKey(event.key, row)) {
      event.preventDefault();
      return;
    }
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
