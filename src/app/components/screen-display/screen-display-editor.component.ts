import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { DialogComponent } from '../../shared/ui/dialog/dialog.component';
import { ButtonComponent } from '../button/button.component';
import {
  SelectButtonComponent,
  type SelectButtonOption,
} from '../selectbutton/selectbutton.component';
import {
  formatScreenDisplayCols,
  parseScreenDisplayCols,
  SCREEN_DISPLAY_BREAKPOINTS,
  SCREEN_DISPLAY_COLUMNS,
  type ScreenDisplayBreakpoints,
  type ScreenDisplayCols,
  type ScreenDisplayLayout,
  type ScreenDisplaySize,
  screenDisplaySize,
} from './screen-layouts';

interface DraftTile {
  key: string;
  cols: ScreenDisplayCols;
}

interface DraftRow {
  id: number;
  // Row of the template whose breakpoints it has. An added row takes the one of its first widget
  key?: string;
  tiles: DraftTile[];
}

interface Tile extends DraftTile {
  name: string;
  // Columns at the size that is shown, and the fewest
  span: number;
  min: number;
  // Hidden while it is in the preview
  dragged: boolean;
  // The placeholder is just before it
  gap: boolean;
}

// row: where the tile would drop, NEW_ROW between two rows. index: its place there, among the tiles
// that are not dragged, or the place of the new row
interface TileDrag {
  tile: Tile;
  row: number;
  index: number;
  width: number;
  height: number;
}

// current: each row at its size on the page, when their breakpoints make them different
type ShownSize = ScreenDisplaySize | 'current';

const NEW_ROW = -1;
// Width of the page for the sizes other than the current one, within the breakpoints
const PAGE_WIDTHS: ScreenDisplayCols = { lg: 1200, md: 768, sm: 400 };
// Narrower, a widget can't be read at this size
const MIN_COLS: ScreenDisplayCols = { lg: 1, md: 2, sm: 3 };
// A press becomes a drag after this distance (px), so that a click stays a click
const DRAG_START = 5;
// With a finger, after this time (ms): before it, the finger scrolls
const TOUCH_DELAY = 300;
// Dragging at this distance (px) of an edge scrolls, by this much on each frame
const SCROLL_EDGE = 50;
const SCROLL_STEP = 10;
// A tall widget is made smaller to be seen whole, down to this share. Then its end is cut
const MIN_FIT = 0.4;

// Picture of a widget: a copy of its elements, without what would act on the page or load again.
// The ids go too: url(#id) then finds the one of the widget itself
function copyOf(source: HTMLElement): HTMLElement {
  const copy = source.cloneNode(true) as HTMLElement;
  // A copied canvas is blank
  const drawings = source.querySelectorAll('canvas');
  copy.querySelectorAll('canvas').forEach((canvas, i) => {
    if (canvas.width && canvas.height) canvas.getContext('2d')?.drawImage(drawings[i], 0, 0);
  });
  copy
    .querySelectorAll('script, iframe, object, embed, video, audio, dialog, [popover]')
    .forEach((element) => element.remove());
  for (const element of [copy, ...copy.querySelectorAll('*')]) {
    // name: a copied radio would take the choice of the real one
    for (const name of ['id', 'name', 'autofocus']) element.removeAttribute(name);
  }
  return copy;
}

// Width of the 12 columns of a row, without the padding around them
function columnsWidth(grid: HTMLElement): number {
  const { paddingLeft, paddingRight } = getComputedStyle(grid);
  return grid.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
}

let nextId = 0;
let nextRow = 0;

// Dialog of m-screen-display: a small copy of the widgets, to drag to another place, and to make
// wider or narrower. Nothing changes on the page before "Save". Not used by itself
@Component({
  selector: 'm-screen-display-editor',
  imports: [
    NgTemplateOutlet,
    UiTranslatePipe,
    DialogComponent,
    ButtonComponent,
    SelectButtonComponent,
  ],
  templateUrl: './screen-display-editor.component.html',
  styleUrls: ['../../shared/base.scss', './screen-display-editor.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScreenDisplayEditorComponent {
  readonly open = model(false);
  readonly layout = input.required<ScreenDisplayLayout>();
  // The one "Reset" goes back to
  readonly templateLayout = input.required<ScreenDisplayLayout>();
  // By key of row
  readonly breakpoints = input.required<ReadonlyMap<string, ScreenDisplayBreakpoints>>();
  // By key: the label of the widget, or its place in the template
  readonly labels = input.required<ReadonlyMap<string, string | number>>();
  // Of the display on the page
  readonly width = input.required<number>();
  // Element of a widget on the page
  readonly widgetElement = input.required<(key: string) => HTMLElement | undefined>();
  // The new layout. Empty when it is the one of the template
  readonly saved = output<ScreenDisplayLayout>();

  protected readonly id = `m-screen-display-${nextId++}`;
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly preview = viewChild<ElementRef<HTMLElement>>('preview');
  private readonly pictures = viewChildren<ElementRef<HTMLElement>>('picture');
  private readonly injector = inject(Injector);
  private readonly language = inject(LanguageService);

  // Size of all the rows on the page, or current when they have several
  private readonly pageSize = computed<ShownSize>(() => {
    const sizes = new Set(this.layout().map(({ key }) => this.sizeOnPage(key)));
    return sizes.size > 1 ? 'current' : ([...sizes][0] ?? screenDisplaySize(this.width()));
  });
  protected readonly sizes = computed(() => {
    const sizes: SelectButtonOption<ShownSize>[] = [
      { value: 'lg', label: 'screenDisplay.lg', icon: 'mi mi-monitor-1' },
      { value: 'md', label: 'screenDisplay.md', icon: 'mi mi-tablet' },
      { value: 'sm', label: 'screenDisplay.sm', icon: 'mi mi-smartphone-1' },
    ];
    return this.pageSize() === 'current'
      ? [{ value: 'current' as const, label: 'screenDisplay.current' }, ...sizes]
      : sizes;
  });

  // Starts again from the page each time the dialog opens
  private readonly draft = linkedSignal<boolean, DraftRow[]>({
    source: this.open,
    computation: () => untracked(() => this.toRows(this.layout())),
  });
  // The widths that are shown, and changed
  protected readonly size = linkedSignal<boolean, ShownSize>({
    source: this.open,
    computation: () => untracked(this.pageSize),
  });

  protected readonly pageWidth = computed(() => {
    const size = this.size();
    if (size === 'current' || size === this.pageSize()) return this.width();
    const rows = [...this.breakpoints().values()];
    const md = rows.map((row) => row.md);
    const sm = rows.map((row) => row.sm);
    if (size === 'lg') return Math.max(PAGE_WIDTHS.lg, ...md);
    if (size === 'md') return Math.max(Math.min(PAGE_WIDTHS.md, ...md), ...sm);
    return Math.max(300, Math.min(PAGE_WIDTHS.sm, ...sm));
  });
  private readonly stageWidth = signal(0);
  // Of the pictures: the widgets have the same proportions as on the page
  protected readonly scale = computed(() =>
    Math.min(1, (this.stageWidth() || this.pageWidth()) / this.pageWidth()),
  );

  protected readonly drag = signal<TileDrag | null>(null);
  // Key of the widget whose edge is dragged
  protected readonly resizing = signal<string | null>(null);
  // Last change, read by the screen readers
  protected readonly announcement = signal('');
  // Removes the listeners of the current press
  private endGesture?: () => void;
  // Top left corner of the preview
  private corner = { x: 0, y: 0 };

  protected readonly rows = computed(() => {
    const drag = this.drag();
    const from = this.draft().find(({ tiles }) => tiles.some(({ key }) => key === drag?.tile.key));
    const rows = this.draft().map(({ id, key, tiles }, i) => {
      const isOver = drag?.row === id;
      const size = this.sizeOf(key ?? from?.key);
      let place = 0;
      const shown = tiles.map((tile): Tile => {
        const dragged = drag?.tile.key === tile.key;
        return {
          ...tile,
          name: this.nameOf(tile.key),
          span: tile.cols[size],
          min: MIN_COLS[size],
          dragged,
          gap: !dragged && isOver && drag.index === place++,
        };
      });
      const count = shown.filter(({ dragged }) => !dragged).length;
      return {
        id,
        name: this.language.t('screenDisplay.row', { index: i + 1 }),
        tiles: shown,
        // An added row has no breakpoints before its first widget
        size: tiles.length ? `screenDisplay.${size}` : '',
        range: tiles.length ? this.rangeOf(size, key) : '',
        isNew: false,
        isOver,
        isEmpty: !count && !isOver,
        isResizing: tiles.some(({ key }) => key === this.resizing()),
        // The placeholder is after the last tile
        gapAtEnd: isOver && drag.index >= count,
        gapSpan: drag?.tile.cols[size],
      };
    });
    if (drag?.row === NEW_ROW) {
      rows.splice(drag.index, 0, {
        id: NEW_ROW,
        name: this.language.t('screenDisplay.newRow'),
        tiles: [],
        size: `screenDisplay.${this.sizeOf(from?.key)}`,
        range: this.rangeOf(this.sizeOf(from?.key), from?.key),
        isNew: true,
        isOver: true,
        isEmpty: false,
        isResizing: false,
        gapAtEnd: true,
        gapSpan: drag.tile.cols[this.sizeOf(from?.key)],
      });
    }
    return rows;
  });

  constructor() {
    effect(() => {
      this.open();
      untracked(() => {
        this.endGesture?.();
        this.announcement.set('');
      });
    });

    afterRenderEffect((onCleanup) => {
      const stage = this.stage()?.nativeElement;
      if (!stage) return;
      const observer = new ResizeObserver(() => this.stageWidth.set(stage.clientWidth));
      observer.observe(stage);
      onCleanup(() => observer.disconnect());
    });

    // A tile that goes to another row is a new one, without its picture
    afterRenderEffect((onCleanup) => {
      const observer = new ResizeObserver((entries) => {
        for (const { target } of entries) this.fit(target as HTMLElement);
      });
      for (const { nativeElement: picture } of this.pictures()) {
        if (!picture.firstChild) {
          const widget = untracked(this.widgetElement)(picture.dataset['key'] ?? '');
          if (widget) picture.append(copyOf(widget));
        }
        observer.observe(picture);
      }
      onCleanup(() => observer.disconnect());
    });

    // In the top layer, over the dialog
    afterRenderEffect(() => {
      const preview = this.preview()?.nativeElement;
      if (!preview) return;
      if (!preview.matches(':popover-open')) preview.showPopover();
      this.placePreview();
    });

    // The finger drags instead of scrolling. Always there: added during a touch, it can be too late
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const keepStill = (event: Event) => {
      if (this.drag()) event.preventDefault();
    };
    host.addEventListener('touchmove', keepStill, { passive: false });
    // Long press
    host.addEventListener('contextmenu', keepStill);
    inject(DestroyRef).onDestroy(() => this.endGesture?.());
  }

  private toRows(layout: ScreenDisplayLayout): DraftRow[] {
    return layout.map(({ key, widgets }) => ({
      id: nextRow++,
      key,
      tiles: widgets.map(({ key, cols }) => ({ key, cols: parseScreenDisplayCols(cols) })),
    }));
  }

  private sizeOnPage(row = ''): ScreenDisplaySize {
    return screenDisplaySize(this.width(), this.breakpointsOf(row));
  }

  private breakpointsOf(row = ''): ScreenDisplayBreakpoints {
    return this.breakpoints().get(row) ?? SCREEN_DISPLAY_BREAKPOINTS;
  }

  // Widths of the display where a row has this size. Empty when its breakpoints leave none
  private rangeOf(size: ScreenDisplaySize, row?: string): string {
    const { md, sm } = this.breakpointsOf(row);
    if (size === 'lg') return `≥ ${Math.max(md, sm)}px`;
    if (size === 'md') return sm < md ? `${sm} – ${md - 1}px` : '';
    return sm > 0 ? `< ${sm}px` : '';
  }

  // The size a row is shown at, from its key
  private sizeOf(row?: string): ScreenDisplaySize {
    const size = this.size();
    return size === 'current' ? this.sizeOnPage(row) : size;
  }

  private nameOf(key: string): string {
    const label = this.labels().get(key) ?? key;
    return typeof label === 'number'
      ? this.language.t('screenDisplay.widget', { index: label })
      : this.language.t(label);
  }

  protected setSize(size: ShownSize | null) {
    if (size) this.size.set(size);
  }

  protected reset() {
    this.draft.set(this.toRows(this.templateLayout()));
    this.announcement.set(this.language.t('screenDisplay.resetDone'));
  }

  protected save() {
    const layout = this.draft()
      .filter(({ tiles }) => tiles.length)
      .map(({ key, tiles }) => ({
        key,
        widgets: tiles.map(({ key, cols }) => ({ key, cols: formatScreenDisplayCols(cols) })),
      }));
    const isTemplate = JSON.stringify(layout) === JSON.stringify(this.templateLayout());
    this.saved.emit(isTemplate ? [] : layout);
    this.open.set(false);
  }

  // --- Rows ---

  protected addRow() {
    const id = nextRow++;
    this.draft.update((rows) => [...rows, { id, tiles: [] }]);
    afterNextRender(() => this.rowElement(id)?.scrollIntoView({ block: 'nearest' }), {
      injector: this.injector,
    });
  }

  protected deleteRow(id: number) {
    const index = this.draft().findIndex((row) => row.id === id);
    this.draft.update((rows) => rows.filter((row) => row.id !== id));
    // The button is gone: the focus goes to the row that took its place
    const next = this.draft()[Math.min(index, this.draft().length - 1)];
    if (next) this.focus(() => this.rowElement(next.id), '.tool:not(:disabled)');
  }

  protected moveRow(id: number, step: number) {
    const rows = [...this.draft()];
    const from = rows.findIndex((row) => row.id === id);
    const to = from + step;
    if (to < 0 || to >= rows.length) return;
    rows.splice(to, 0, ...rows.splice(from, 1));
    this.draft.set(rows);
    this.announcement.set(
      this.language.t('screenDisplay.rowMoved', { position: to + 1, total: rows.length }),
    );
    // At the end, the button is disabled: the other one takes the focus
    const isLast = to === (step < 0 ? 0 : rows.length - 1);
    const button = step < 0 === isLast ? '.down' : '.up';
    this.focus(() => this.rowElement(id), button);
  }

  // --- Widgets ---

  // index: among the other tiles of the row, or the place of the new row
  private place(key: string, to: number, index: number) {
    const before = this.draft();
    const from = before.find(({ tiles }) => tiles.some((tile) => tile.key === key));
    const tile = from?.tiles.find((other) => other.key === key);
    if (!from || !tile) return;
    const rows = before.map((row) => ({
      ...row,
      tiles: row.tiles.filter((other) => other !== tile),
    }));
    if (to === NEW_ROW) rows.splice(index, 0, { id: nextRow++, key: from.key, tiles: [tile] });
    else {
      const row = rows.find(({ id }) => id === to);
      if (!row) return;
      row.key ??= from.key;
      row.tiles.splice(index, 0, tile);
    }
    // Its row goes with its last tile. The rows just added wait for theirs
    const after = rows.filter(({ id, tiles }) => tiles.length || id !== from.id);
    const order = (list: DraftRow[]) => JSON.stringify(list.map((row) => row.tiles));
    if (order(after) === order(before)) return;

    this.draft.set(after);
    const row = after.findIndex(({ tiles }) => tiles.includes(tile));
    this.announcement.set(
      this.language.t('screenDisplay.moved', {
        name: this.nameOf(key),
        row: row + 1,
        position: after[row].tiles.indexOf(tile) + 1,
        total: after[row].tiles.length,
      }),
    );
  }

  private setSpan(key: string, span: number) {
    this.draft.update((rows) =>
      rows.map((row) => ({
        ...row,
        tiles: row.tiles.map((tile) => {
          if (tile.key !== key) return tile;
          const size = this.sizeOf(row.key);
          // The template can go under the minimum
          const min = Math.min(MIN_COLS[size], tile.cols[size]);
          const value = Math.max(min, Math.min(SCREEN_DISPLAY_COLUMNS, span));
          return { ...tile, cols: { ...tile.cols, [size]: value } };
        }),
      })),
    );
  }

  protected resize({ key, span }: Tile, step: number) {
    this.setSpan(key, span + step);
    this.announceSpan(key);
  }

  private announceSpan(key: string) {
    const tile = this.rows()
      .flatMap(({ tiles }) => tiles)
      .find((other) => other.key === key);
    if (!tile) return;
    this.announcement.set(
      this.language.t('screenDisplay.resized', { name: tile.name, count: tile.span }),
    );
  }

  // Left and right in the row, up and down to the other rows, or to a new one after the last
  protected onGripKeydown(event: KeyboardEvent, key: string) {
    const rows = this.draft();
    const at = rows.findIndex(({ tiles }) => tiles.some((tile) => tile.key === key));
    if (at === -1 || this.drag()) return;
    const { id, tiles } = rows[at];
    const index = tiles.findIndex((tile) => tile.key === key);
    const forward = this.isRtl() ? 'ArrowLeft' : 'ArrowRight';
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const next = index + (event.key === forward ? 1 : -1);
      if (next >= 0 && next < tiles.length) this.place(key, id, next);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      const down = event.key === 'ArrowDown';
      const row = rows[at + (down ? 1 : -1)];
      if (row) this.place(key, row.id, Math.min(index, row.tiles.length));
      else this.place(key, NEW_ROW, down ? rows.length : 0);
    } else return;
    event.preventDefault();
    this.focusGrip(key);
  }

  // --- Elements ---

  private rowElement(id: number): HTMLElement | null | undefined {
    return this.stage()?.nativeElement.querySelector<HTMLElement>(`:scope > [data-id="${id}"]`);
  }

  private tileElement(key: string): HTMLElement | undefined {
    const tiles = this.stage()?.nativeElement.querySelectorAll<HTMLElement>('.tile') ?? [];
    return [...tiles].find((tile) => tile.dataset['key'] === key);
  }

  // Once the change is drawn
  private focus(
    parent: () => HTMLElement | null | undefined,
    selector: string,
    preventScroll = false,
  ) {
    afterNextRender(
      () => parent()?.querySelector<HTMLElement>(selector)?.focus({ preventScroll }),
      { injector: this.injector },
    );
  }

  private focusGrip(key: string, preventScroll = false) {
    this.focus(() => this.tileElement(key), '.grip', preventScroll);
  }

  private isRtl(): boolean {
    const stage = this.stage()?.nativeElement;
    return !!stage && getComputedStyle(stage).direction === 'rtl';
  }

  private fit(picture: HTMLElement) {
    const height = picture.offsetHeight * this.scale();
    if (!height) return;
    const fit = Math.min(1, Math.max(MIN_FIT, picture.parentElement!.clientHeight / height));
    picture.style.setProperty('--fit', String(fit));
  }

  // --- Drag of an edge ---

  protected startResize(event: PointerEvent, { key, span }: Tile) {
    // Not a drag of the tile
    event.stopPropagation();
    if (event.button || !event.isPrimary) return;
    event.preventDefault();
    this.endGesture?.();
    const handle = event.currentTarget as HTMLElement;
    const grid = handle.closest<HTMLElement>('.tiles')!;
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    const column = (columnsWidth(grid) + gap) / SCREEN_DISPLAY_COLUMNS;
    const direction = this.isRtl() ? -1 : 1;
    const listeners = new AbortController();
    const options = { signal: listeners.signal, capture: true };
    const end = () => {
      listeners.abort();
      this.endGesture = undefined;
      this.resizing.set(null);
    };
    this.endGesture = end;
    handle.setPointerCapture(event.pointerId);
    this.resizing.set(key);

    const page = handle.ownerDocument;
    page.addEventListener(
      'pointermove',
      (move) => {
        if (move.pointerId !== event.pointerId) return;
        const pixels = (move.clientX - event.clientX) * direction;
        this.setSpan(key, span + Math.round(pixels / column));
      },
      options,
    );
    page.addEventListener(
      'pointerup',
      (up) => {
        if (up.pointerId !== event.pointerId) return;
        end();
        this.announceSpan(key);
      },
      options,
    );
    const cancel = () => {
      this.setSpan(key, span);
      end();
    };
    page.addEventListener('pointercancel', cancel, options);
    this.onEscape(page, options, cancel);
  }

  // Only the drag, not the dialog
  private onEscape(
    page: Document,
    options: AddEventListenerOptions,
    cancel: () => void,
    isOn = () => true,
  ) {
    page.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape' || !isOn()) return;
        event.preventDefault();
        event.stopPropagation();
        cancel();
      },
      options,
    );
  }

  // --- Drag of a tile ---

  protected startDrag(event: PointerEvent, tile: Tile) {
    if (event.button || !event.isPrimary) return;
    if ((event.target as Element).closest('.width')) return;
    this.endGesture?.();
    const source = event.currentTarget as HTMLElement;
    const stage = this.stage()!.nativeElement;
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
      this.dragTo(stage, point);
    };
    // On every frame rather than on every move: near an edge, the rows scroll under a still pointer
    const follow = () => {
      if (!this.drag()) return;
      this.scrollTo(stage, point);
      update();
      frame = requestAnimationFrame(follow);
    };
    const begin = () => {
      const row = this.draft().find(({ tiles }) => tiles.some(({ key }) => key === tile.key));
      if (!row) return end();
      const box = source.getBoundingClientRect();
      offset = { x: event.clientX - box.left, y: event.clientY - box.top };
      this.corner = { x: point.clientX - offset.x, y: point.clientY - offset.y };
      // On the stage, that stays while the tiles move
      stage.setPointerCapture(event.pointerId);
      this.drag.set({
        tile,
        row: row.id,
        index: row.tiles.findIndex(({ key }) => key === tile.key),
        width: box.width,
        height: box.height,
      });
      // The rows are drawn with the placeholder first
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
      this.focusGrip(tile.key, true);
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
        if (drag) this.place(tile.key, drag.row, drag.index);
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
    this.onEscape(page, options, end, () => !!this.drag());
    // The browser would drag the pictures and the links
    page.addEventListener('dragstart', (native) => native.preventDefault(), options);
  }

  private placePreview() {
    const preview = this.preview()?.nativeElement;
    if (preview) preview.style.transform = `translate(${this.corner.x}px, ${this.corner.y}px)`;
  }

  // Finds the place under the pointer: in a row, or between two of them for a new row
  private dragTo(stage: HTMLElement, { clientX: x, clientY: y }: PointerEvent) {
    const drag = this.drag();
    if (!drag) return;
    const rows = [...stage.querySelectorAll<HTMLElement>(':scope > .row')];
    const over = rows.find((row) => {
      const { top, bottom } = row.getBoundingClientRect();
      return y >= top && y <= bottom;
    });
    // Already in the new row
    if (over?.classList.contains('new')) return;
    let row = NEW_ROW;
    let index: number;
    if (over) {
      row = Number(over.dataset['id']);
      index = this.indexIn(over, x, y);
    } else {
      index = rows.filter((other) => {
        const { top, height } = other.getBoundingClientRect();
        return !other.classList.contains('new') && top + height / 2 < y;
      }).length;
    }
    if (row !== drag.row || index !== drag.index) this.drag.set({ ...drag, row, index });
  }

  // Number of tiles before the pointer, line by line
  private indexIn(row: HTMLElement, x: number, y: number): number {
    const line = columnsWidth(row.querySelector<HTMLElement>('.tiles')!);
    const rtl = this.isRtl();
    return [...row.querySelectorAll<HTMLElement>('.tile:not(.dragged)')].filter((tile) => {
      const { left, top, bottom, width, height } = tile.getBoundingClientRect();
      if (bottom < y) return true;
      if (top > y) return false;
      // Alone on its line: above or under it
      if (width > line - 2) return top + height / 2 < y;
      const middle = left + width / 2;
      return rtl ? middle > x : middle < x;
    }).length;
  }

  // Scrolls the dialog when the pointer is near its top or its bottom
  private scrollTo(stage: HTMLElement, { clientY }: PointerEvent) {
    let area = stage.parentElement;
    while (
      area &&
      !(
        area.scrollHeight > area.clientHeight &&
        /auto|scroll/.test(getComputedStyle(area).overflowY)
      )
    ) {
      area = area.parentElement;
    }
    if (!area) return;
    const { top, bottom } = area.getBoundingClientRect();
    if (clientY < top + SCROLL_EDGE) area.scrollTop -= SCROLL_STEP;
    else if (clientY > bottom - SCROLL_EDGE) area.scrollTop += SCROLL_STEP;
  }
}
