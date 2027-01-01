import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { focusByArrow } from '../../shared/a11y/keyboard';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ButtonComponent } from '../button/button.component';

export type PickListSide = 'source' | 'target';
export type PickListLayout = 'vertical' | 'horizontal';

// Items that were moved. index: place of the first one in its new list
export interface PickListMove<T = unknown> {
  items: T[];
  from: PickListSide;
  to: PickListSide;
  index: number;
}

interface PickListRow<T> {
  item: T;
  key: unknown;
  label: string;
  selected: boolean;
  // Hidden while it is in the preview
  dragged: boolean;
  // The placeholder is just before it
  gap: boolean;
}

// index: where the items would drop, among the ones that are not dragged
interface PickListDrag<T> {
  row: PickListRow<T>;
  keys: ReadonlySet<unknown>;
  from: PickListSide;
  to: PickListSide;
  index: number;
  width: number;
  height: number;
}

// A press becomes a drag after this distance (px), so that a click stays a click
const DRAG_START = 5;
// With a finger, after this time (ms): before it, the finger scrolls the list
const TOUCH_DELAY = 300;
// Dragging at this distance (px) of an edge scrolls, up to this speed (px per frame)
const SCROLL_EDGE = 40;
const SCROLL_SPEED = 10;

const scrollSpeed = (at: number, start: number, end: number): number => {
  const over =
    at < start + SCROLL_EDGE ? at - start - SCROLL_EDGE : Math.max(0, at - end + SCROLL_EDGE);
  const speed = Math.round((over / SCROLL_EDGE) * SCROLL_SPEED);
  return Math.max(-SCROLL_SPEED, Math.min(SCROLL_SPEED, speed));
};

const otherSide = (side: PickListSide): PickListSide => (side === 'source' ? 'target' : 'source');

let nextId = 0;

// Two lists, to pick items from one into the other: drag them, or select them and use the buttons.
// The items can also be dragged to another place of their list.
// <m-pick-list [(source)]="people" [(target)]="team" sourceTitle="People" targetTitle="Team" />
// Custom content of the items: <ng-template #item let-item>. The preview that follows the pointer
// has it too, with the size of the dragged item.
@Component({
  selector: 'm-pick-list',
  imports: [NgTemplateOutlet, UiTranslatePipe, ButtonComponent],
  templateUrl: './pick-list.component.html',
  styleUrls: ['../../shared/base.scss', './pick-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'layout()',
    '[class.dragging]': '!!drag()',
    '[class.disabled]': 'disabled()',
  },
})
export class PickListComponent<T = unknown> {
  readonly source = model<readonly T[]>([]);
  readonly target = model<readonly T[]>([]);
  // Field with the key of an item, unique in both lists. Texts and numbers are their own key
  readonly itemKey = input('id');
  // Field with the text of an item: shown without a template, and read by the screen readers
  readonly itemLabel = input('name');
  // Texts or translation keys
  readonly sourceTitle = input('pickList.source');
  readonly targetTitle = input('pickList.target');
  // Shown in an empty list
  readonly sourceEmpty = input('pickList.empty');
  readonly targetEmpty = input('pickList.empty');
  // Shown in the placeholder, where the dragged items would drop
  readonly dropLabel = input('pickList.drop');
  // vertical: one list above the other · horizontal: side by side
  readonly layout = input<PickListLayout>('vertical');
  readonly disabled = input(false, { transform: booleanAttribute });
  // Keys of the selected items, in both lists. They stay selected when they move
  readonly selection = model<readonly unknown[]>([]);
  // After any move, also inside a list
  readonly moved = output<PickListMove<T>>();

  protected readonly id = `m-pick-list-${nextId++}`;
  protected readonly itemTpl = contentChild<TemplateRef<{ $implicit: T }>>('item');
  private readonly preview = viewChild<ElementRef<HTMLElement>>('preview');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly language = inject(LanguageService);

  protected readonly drag = signal<PickListDrag<T> | null>(null);
  // Last move, read by the screen readers
  protected readonly announcement = signal('');
  // Item that Tab reaches in its list. In the other one, it is the first
  private readonly active = signal<unknown>(undefined);
  // Where a selection with Shift starts
  private anchor: unknown;
  // Removes the listeners of the current press
  private endGesture?: () => void;
  // Top left corner of the preview
  private corner = { x: 0, y: 0 };

  private readonly selected = computed(() => new Set(this.selection()));

  protected readonly lists = computed(() =>
    (['source', 'target'] as const).map((side) => {
      const rows = this.rowsOf(side);
      const drag = this.drag();
      const count = rows.filter(({ dragged }) => !dragged).length;
      const isOver = drag?.to === side;
      const active = rows.some(({ key }) => key === this.active()) ? this.active() : rows[0]?.key;
      return {
        side,
        rows,
        active,
        title: side === 'source' ? this.sourceTitle() : this.targetTitle(),
        empty: side === 'source' ? this.sourceEmpty() : this.targetEmpty(),
        // The placeholder is after the last item
        gapAtEnd: isOver && drag.index >= count,
        isEmpty: !count && !isOver,
        hasSelected: rows.some(({ selected }) => selected),
      };
    }),
  );

  protected readonly buttons = computed(() => {
    const arrows = this.layout() === 'vertical' ? ['down', 'up'] : ['right', 'left'];
    return this.lists().flatMap(({ side, rows, hasSelected }, i) =>
      [false, true].map((all) => ({
        from: side,
        all,
        icon: `mi mi-chevron${all ? 's' : ''}-${arrows[i]}`,
        label: all ? 'pickList.moveAll' : 'pickList.move',
        to: side === 'source' ? this.targetTitle() : this.sourceTitle(),
        disabled: this.disabled() || !(all ? rows.length : hasSelected),
      })),
    );
  });

  constructor() {
    // The places of a drag are lost when the lists change under it
    effect(() => {
      this.source();
      this.target();
      this.disabled();
      untracked(() => this.endGesture?.());
    });

    // In the top layer: neither cut by the list, nor moved by a transform around the component
    afterRenderEffect(() => {
      const preview = this.preview()?.nativeElement;
      if (!preview) return;
      if (!preview.matches(':popover-open')) preview.showPopover();
      this.placePreview();
    });

    // The finger drags instead of scrolling. Always there: added during a touch, it can be too late
    const keepStill = (event: Event) => {
      if (this.drag()) event.preventDefault();
    };
    this.host.addEventListener('touchmove', keepStill, { passive: false });
    // Long press
    this.host.addEventListener('contextmenu', keepStill);
    inject(DestroyRef).onDestroy(() => this.endGesture?.());
  }

  private listOf(side: PickListSide): readonly T[] {
    return side === 'source' ? this.source() : this.target();
  }

  private read(item: T, field: string): unknown {
    return typeof item === 'object' && item ? (item as Record<string, unknown>)[field] : item;
  }

  private keyOf(item: T): unknown {
    return this.read(item, this.itemKey());
  }

  private rowsOf(side: PickListSide): PickListRow<T>[] {
    const drag = this.drag();
    let place = 0;
    return this.listOf(side).map((item) => {
      const key = this.keyOf(item);
      const dragged = !!drag?.keys.has(key);
      return {
        item,
        key,
        label: String(this.read(item, this.itemLabel()) ?? ''),
        selected: this.selected().has(key),
        dragged,
        gap: !dragged && drag?.to === side && drag.index === place++,
      };
    });
  }

  // The selected items of the list when this one is selected, or only this one
  private keysWith(side: PickListSide, { key, selected }: PickListRow<T>): Set<unknown> {
    if (!selected) return new Set([key]);
    const keys = this.listOf(side).map((item) => this.keyOf(item));
    return new Set(keys.filter((other) => this.selected().has(other)));
  }

  // --- Selection ---

  // A click selects only this item. Ctrl (or a finger) adds it or takes it out, Shift selects up to it
  protected onClick(event: MouseEvent, side: PickListSide, { key }: PickListRow<T>) {
    if (this.disabled()) return;
    const byTouch = (event as PointerEvent).pointerType === 'touch';
    if (event.shiftKey) this.selectTo(side, key);
    else if (event.ctrlKey || event.metaKey || byTouch) this.toggle(key);
    else {
      this.anchor = key;
      this.selection.set([key]);
    }
  }

  private toggle(key: unknown) {
    this.anchor = key;
    this.selection.update((keys) =>
      keys.includes(key) ? keys.filter((other) => other !== key) : [...keys, key],
    );
  }

  private selectTo(side: PickListSide, key: unknown) {
    const keys = this.listOf(side).map((item) => this.keyOf(item));
    const to = keys.indexOf(key);
    const from = keys.indexOf(this.anchor);
    if (from === -1) this.anchor = key;
    const start = from === -1 ? to : from;
    this.selection.set(keys.slice(Math.min(start, to), Math.max(start, to) + 1));
  }

  protected onFocus({ key }: PickListRow<T>) {
    this.active.set(key);
  }

  protected onKeydown(event: KeyboardEvent, side: PickListSide, row: PickListRow<T>) {
    if (this.drag()) return;
    const { key, altKey, shiftKey } = event;
    if (altKey) {
      const step = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
      if (!step || this.disabled()) return;
      event.preventDefault();
      const list = this.listOf(side);
      const index = list.indexOf(row.item) + step;
      if (index < 0 || index >= list.length) return;
      this.move(new Set([row.key]), side, side, index);
      this.focusItem(row.key);
      return;
    }

    const list = event.currentTarget as HTMLElement;
    const items = [...list.parentElement!.querySelectorAll<HTMLElement>('[role="option"]')];
    const next = focusByArrow(event, items, 'vertical');
    if (next) {
      if (shiftKey && !this.disabled()) {
        // From the item left by the arrow, unless it is already in the selection
        if (!row.selected) this.anchor = row.key;
        this.selectTo(side, this.keyOf(this.listOf(side)[items.indexOf(next)]));
      }
      return;
    }

    const isAll = key.toLowerCase() === 'a' && (event.ctrlKey || event.metaKey);
    if (this.disabled() || (key !== ' ' && key !== 'Enter' && !isAll)) return;
    event.preventDefault();
    if (isAll) this.selection.set(this.listOf(side).map((item) => this.keyOf(item)));
    else if (key === ' ') this.toggle(row.key);
    else {
      // The focus stays in the list, to pick the next one
      const keys = this.keysWith(side, row);
      const rest = this.listOf(side).filter((item) => !keys.has(this.keyOf(item)));
      const index = Math.min(this.listOf(side).indexOf(row.item), rest.length - 1);
      this.move(keys, side, otherSide(side));
      this.focusItem(rest.length ? this.keyOf(rest[index]) : row.key);
    }
  }

  // --- Moves ---

  protected moveFrom(from: PickListSide, all: boolean) {
    const items = this.listOf(from);
    const keys = items.map((item) => this.keyOf(item));
    const moving = all ? keys : keys.filter((key) => this.selected().has(key));
    if (this.disabled() || !moving.length) return;
    this.move(new Set(moving), from, otherSide(from));
    // The button is now disabled, and would lose the focus
    this.focusItem(moving[0]);
  }

  // index: among the items that don't move, the end by default
  private move(keys: ReadonlySet<unknown>, from: PickListSide, to: PickListSide, index = Infinity) {
    const before = this.listOf(from);
    const items = before.filter((item) => keys.has(this.keyOf(item)));
    const rest = before.filter((item) => !keys.has(this.keyOf(item)));
    const others = from === to ? rest : this.listOf(to);
    const place = Math.min(index, others.length);
    const after = [...others.slice(0, place), ...items, ...others.slice(place)];
    if (from === to && after.every((item, i) => item === before[i])) return;

    if (from !== to) this[from].set(rest);
    this[to].set(after);
    this.announcement.set(this.describe(items, from, to, place, after.length));
    this.moved.emit({ items, from, to, index: place });
  }

  private describe(
    items: readonly T[],
    from: PickListSide,
    to: PickListSide,
    index: number,
    total: number,
  ): string {
    const list = this.language.t(to === 'source' ? this.sourceTitle() : this.targetTitle());
    const name =
      items.length === 1
        ? this.language.t(String(this.read(items[0], this.itemLabel()) ?? ''))
        : this.language.t('pickList.items', { count: items.length });
    return from === to
      ? this.language.t('pickList.reordered', { name, position: index + 1, total })
      : this.language.t('pickList.moved', { name, list });
  }

  // Once the item is at its new place
  private focusItem(key: unknown, preventScroll = false) {
    this.active.set(key);
    afterNextRender(
      () => {
        const list = this.lists().find(({ rows }) => rows.some((row) => row.key === key));
        const index = list?.rows.findIndex((row) => row.key === key) ?? -1;
        if (!list || index === -1) return;
        const item = this.optionsOf(this.panelOf(list.side))[index];
        item?.focus({ preventScroll: true });
        if (!preventScroll) item?.scrollIntoView({ block: 'nearest' });
      },
      { injector: this.injector },
    );
  }

  private panelOf(side: PickListSide): HTMLElement {
    return this.host.querySelector<HTMLElement>(`:scope > .panel.${side}`)!;
  }

  private optionsOf(panel: HTMLElement): HTMLElement[] {
    return [...panel.querySelectorAll<HTMLElement>(':scope > ul > .item')];
  }

  // --- Drag and drop ---

  protected startDrag(event: PointerEvent, side: PickListSide, row: PickListRow<T>) {
    if (this.disabled() || event.button || !event.isPrimary) return;
    this.endGesture?.();
    const source = event.currentTarget as HTMLElement;
    const page = source.ownerDocument;
    const byTouch = event.pointerType === 'touch';
    const listeners = new AbortController();
    const options = { signal: listeners.signal, capture: true };
    let point = event;
    let offset = { x: 0, y: 0 };
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const update = () => {
      this.corner = { x: point.clientX - offset.x, y: point.clientY - offset.y };
      this.placePreview();
      this.dragTo(point);
    };
    // On every frame rather than on every move: near an edge, the list scrolls under a still pointer
    const follow = () => {
      if (!this.drag()) return;
      this.scrollTo(point);
      update();
      frame = requestAnimationFrame(follow);
    };
    const begin = () => {
      const box = source.getBoundingClientRect();
      offset = { x: event.clientX - box.left, y: event.clientY - box.top };
      const keys = this.keysWith(side, row);
      const rows = this.rowsOf(side);
      const before = rows.slice(
        0,
        rows.findIndex(({ key }) => key === row.key),
      );
      // On the component, that stays while the items move: the click that follows is not on an item
      this.host.setPointerCapture(event.pointerId);
      this.drag.set({
        row,
        keys,
        from: side,
        to: side,
        index: before.filter(({ key }) => !keys.has(key)).length,
        width: box.width,
        height: box.height,
      });
      this.corner = { x: point.clientX - offset.x, y: point.clientY - offset.y };
      // The lists are drawn with the placeholder first
      frame = requestAnimationFrame(follow);
    };
    const end = () => {
      listeners.abort();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      this.endGesture = undefined;
      if (!this.drag()) return;
      this.drag.set(null);
      // It was hidden, and lost the focus
      this.focusItem(row.key, true);
    };
    this.endGesture = end;
    if (byTouch) timer = setTimeout(begin, TOUCH_DELAY);

    page.addEventListener(
      'pointermove',
      (move) => {
        if (move.pointerId !== event.pointerId) return;
        point = move;
        const distance = Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY);
        if (this.drag() || distance < DRAG_START) return;
        // A finger that moves before the delay scrolls
        if (byTouch) end();
        else begin();
      },
      options,
    );
    page.addEventListener(
      'pointerup',
      (up) => {
        if (up.pointerId !== event.pointerId) return;
        point = up;
        if (this.drag()) update();
        const drag = this.drag();
        end();
        if (drag) this.move(drag.keys, drag.from, drag.to, drag.index);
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
        if (key.key !== 'Escape' || !this.drag()) return;
        // Only the drag, not the dialog around the lists
        key.preventDefault();
        key.stopPropagation();
        end();
      },
      options,
    );
    // The browser would drag the pictures and the links of the items
    page.addEventListener('dragstart', (native) => native.preventDefault(), options);
  }

  private placePreview() {
    const preview = this.preview()?.nativeElement;
    if (preview) preview.style.transform = `translate(${this.corner.x}px, ${this.corner.y}px)`;
  }

  // List under the pointer
  private sideAt({ clientX, clientY }: PointerEvent): PickListSide | undefined {
    return (['source', 'target'] as const).find((side) => {
      const { left, right, top, bottom } = this.panelOf(side).getBoundingClientRect();
      return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
    });
  }

  // Finds the place under the preview. Out of the lists, it stays at the last one
  private dragTo(point: PointerEvent) {
    const drag = this.drag();
    const to = this.sideAt(point);
    if (!drag || !to) return;
    const middle = this.corner.y + drag.height / 2;
    const index = this.optionsOf(this.panelOf(to)).filter((item) => {
      if (item.classList.contains('dragged')) return false;
      const { top, height } = item.getBoundingClientRect();
      return top + height / 2 < middle;
    }).length;
    if (to !== drag.to || index !== drag.index) this.drag.set({ ...drag, to, index });
  }

  // Scrolls the list when the pointer is near its edges, or what scrolls around the component
  private scrollTo(point: PointerEvent) {
    const side = this.sideAt(point);
    const list = side && this.panelOf(side).querySelector('ul');
    if (list) {
      const { top, bottom } = list.getBoundingClientRect();
      const before = list.scrollTop;
      list.scrollTop += scrollSpeed(point.clientY, top, bottom);
      if (list.scrollTop !== before) return;
    }
    const page = this.host.ownerDocument;
    const root = page.scrollingElement ?? page.documentElement;
    let parent = this.host.parentElement ?? root;
    while (
      parent !== root &&
      !(
        parent.scrollHeight > parent.clientHeight &&
        /auto|scroll/.test(getComputedStyle(parent).overflowY)
      )
    ) {
      parent = parent.parentElement ?? root;
    }
    const area = parent.getBoundingClientRect();
    const height = page.documentElement.clientHeight;
    const top = parent === root ? 0 : Math.max(0, area.top);
    const bottom = parent === root ? height : Math.min(height, area.bottom);
    const speed = scrollSpeed(point.clientY, top, bottom);
    // Only while the lists go on beyond the edge
    const box = this.host.getBoundingClientRect();
    if (speed < 0 ? box.top < top : box.bottom > bottom) parent.scrollTop += speed;
  }
}
