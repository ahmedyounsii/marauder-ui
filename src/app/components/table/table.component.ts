import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { searchable } from '../../shared/text/searchable';
import { LanguageService } from '../../services/language.service';
import { ButtonComponent } from '../button/button.component';
import { CheckboxComponent } from '../checkbox/checkbox.component';
import { EmptyComponent } from '../empty/empty.component';
import { type PageChange, PaginatorComponent } from '../paginator/paginator.component';
import { PopoverComponent } from '../popover/popover.component';
import { RadioComponent } from '../radio/radio.component';
import { SkeletonComponent } from '../skeleton/skeleton.component';
import { TagComponent, type TagDisplay, type TagSize, type TagVariant } from '../tag/tag.component';
import { TableFilterComponent } from './table-filter.component';
import {
  downloadFile,
  type TableExportCell,
  type TableExportColumn,
  toCsv,
  toXlsx,
} from './table-export';
import { columnFormatter, columnTotal, type TableTotal, totalText } from './table-format';
import {
  filterTest,
  isFilterEmpty,
  readField as read,
  sortRows,
  type TableFilter,
  type TableFilters,
  type TableQuery,
  type TableSort,
  tagLabels,
} from './table-query';

// How a value shows in a 'tag' column
export type TableTag = {
  // Text or translation key, the value itself by default
  label?: string;
  variant?: TagVariant;
  // Icon classes, e.g. "mi mi-tick"
  icon?: string;
};

type TableColumnBase = {
  // Key of the value in the row, with dots for nested ones ('customer.name')
  field: string;
  // Text or translation key
  title: string;
  // Icon classes shown before the title, e.g. "mi mi-user-1"
  icon?: string;
  // Numbers and currencies go right by default, the others left
  align?: 'left' | 'center' | 'right';
  // CSS width, e.g. '120px'
  width?: string;
  // Stays in view while the table scrolls sideways: on the left (true) or on the right
  frozen?: boolean | 'left' | 'right';
  // Sorted by a click on its title
  sortable?: boolean;
  // Order of two values, both there, instead of the one of the type (numbers, dates, letters)
  compare?: (a: any, b: any) => number;
  // Button in its header to filter it, with the fields of its type. Not for the images
  filterable?: boolean;
  // Under the column, for all the rows found: 'sum', 'average', 'min', 'max', 'count', or a function
  // of the rows. [groupTotals] shows it under each group too
  total?: TableTotal;
  // false: always shown, not in the list of [columnChooser]
  hideable?: boolean;
  // false: not in the exported files
  exportable?: boolean;
  // What the exported files have instead of the value, e.g. for a custom cell
  exportValue?: (row: any) => string | number | Date | null;
};

export type TableColumn = TableColumnBase &
  (
    | { type?: 'text' }
    | { type: 'number'; format?: Intl.NumberFormatOptions }
    // ISO code, e.g. 'TND'
    | { type: 'currency'; currency: string }
    // Date, timestamp or ISO string
    | { type: 'date'; format?: Intl.DateTimeFormatOptions }
    // Tick or cross
    | { type: 'boolean' }
    // Picture url; altField: key of its description in the row
    | { type: 'image'; altField?: string }
    // One tag, or several when the value is an array. tags: look of each value
    | {
        type: 'tag';
        tags?: Record<string, TableTag>;
        display?: TagDisplay;
        size?: TagSize;
      }
  );

export type TableColumnType = NonNullable<TableColumn['type']>;

// Options of the pagination, the same as the inputs of m-paginator
export type TablePaginator = {
  // e.g. [10, 20, 50]: dropdown of the rows per page
  rowsPerPageOptions?: number[];
  // Page numbers shown at once, 5 by default
  pageLinkSize?: number;
  showPageLinks?: boolean;
  showFirstLastIcon?: boolean;
  showCurrentPageReport?: boolean;
  // With {currentPage}, {totalPages}, {first}, {last}, {rows} and {totalRecords}
  currentPageReportTemplate?: string;
  showJumpToPageDropdown?: boolean;
  showJumpToPageInput?: boolean;
  // false: hidden with a single page
  alwaysShow?: boolean;
};

// Context of a custom cell: let-value (the field's value), let-row="row", let-column="column".
// content: what the column shows without the template, to draw it with ngTemplateOutlet
export type TableCellContext = {
  $implicit: any;
  row: any;
  column: TableColumn;
  content: TemplateRef<unknown>;
};

// Custom cells given to [cells]: the template of each field
export type TableCells = Record<string, TemplateRef<any> | null | undefined>;

// Custom cell of a column, whatever its type:
// <ng-template mTableCell="actions" let-row="row">...</ng-template>
@Directive({ selector: 'ng-template[mTableCell]' })
export class TableCellDirective {
  // Field of the column
  readonly mTableCell = input.required<string>();
  readonly template = inject<TemplateRef<TableCellContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: TableCellDirective,
    context: unknown,
  ): context is TableCellContext {
    return true;
  }
}

// Details of a row, shown under it with the arrow at its start:
// <ng-template mTableExpand let-row>...</ng-template>
@Directive({ selector: 'ng-template[mTableExpand]' })
export class TableExpandDirective {
  readonly template = inject<TemplateRef<{ $implicit: any }>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: TableExpandDirective,
    context: unknown,
  ): context is { $implicit: any } {
    return true;
  }
}

// Group of rows given to mTableGroup: let-value (what they share), let-label="label" (its text),
// let-rows="rows" (all its rows, also the ones on other pages), let-count="count"
export type TableGroupContext = { $implicit: any; label: string; rows: any[]; count: number };

// Title of the groups of [groupBy], after their arrow:
// <ng-template mTableGroup let-label="label" let-count="count">...</ng-template>
@Directive({ selector: 'ng-template[mTableGroup]' })
export class TableGroupDirective {
  readonly template = inject<TemplateRef<TableGroupContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: TableGroupDirective,
    context: unknown,
  ): context is TableGroupContext {
    return true;
  }
}

// rows: every row found (default), the ones of the page, or the selected ones
export type TableExportOptions = {
  // Without its extension
  filename?: string;
  rows?: 'all' | 'page' | 'selected';
  // Also the columns hidden by the user
  hiddenColumns?: boolean;
};

// separator: ',' by default. ';' for the Excel of the countries that write 1,5
export type TableCsvOptions = TableExportOptions & { separator?: string };
export type TableExcelOptions = TableExportOptions & { sheetName?: string };

// What [stateKey] keeps. order: fields of the columns. widths: px, by field
export type TableState = {
  sort: TableSort[];
  filters: TableFilters;
  rows: number;
  hidden: string[];
  collapsed: unknown[];
  order: string[] | null;
  widths: Record<string, number> | null;
};

// index: place of the row in the whole list
export type TableRowClick = { row: any; index: number; event: Event };

// The row went from dragIndex to dropIndex, its places in the whole list.
// data: [data] in the new order, in a new array
export type TableRowReorder = { dragIndex: number; dropIndex: number; data: unknown[] };

// The same for a column. columns: [config] in the new order, in a new array
export type TableColumnReorder = { dragIndex: number; dropIndex: number; columns: TableColumn[] };

// width: the new one, in px. columns: [config] with the width of every column, in a new array.
// Given back as [config], the table shows the same widths
export type TableColumnResize = { field: string; width: number; columns: TableColumn[] };

let nextId = 0;

type Cell = {
  value: unknown;
  // Nothing to show: a dash
  empty: boolean;
  text: string;
  tags: Required<TableTag>[];
};

type Row = {
  row: unknown;
  index: number;
  // Place among the rows found, on all the pages
  position: number;
  key: unknown;
  cells: Cell[];
  // Empty row of a first loading
  placeholder?: boolean;
  // With [groupBy]: the group that starts with this row on the page, and the one that ends with it
  starts?: Group;
  ends?: Group;
  // Its group is closed
  hidden?: boolean;
};

type Group = {
  key: unknown;
  label: string;
  items: { row: unknown; index: number }[];
  context: TableGroupContext;
};

// The columns in a saved order. The new ones, not in it, go last
const arrange = (columns: TableColumn[], order: string[] | null): TableColumn[] => {
  if (!order) return columns;
  const place = ({ field }: TableColumn) => {
    const index = order.indexOf(field);
    return index < 0 ? order.length : index;
  };
  return [...columns].sort((a, b) => place(a) - place(b));
};

// Place of a frozen column: distance to its side, and whether it borders the scrolling ones
type Frozen = { side: 'left' | 'right'; offset: number; edge: boolean };

// Frozen columns let go when they take more than this share of the table (small screens):
// there would be no room left to see the others
const MAX_FROZEN_SHARE = 2 / 3;

// Number from 0 to 1 that looks random, but is always the same for a cell: the skeletons don't
// move when the table is drawn again
const random = (row: number, column: number) => {
  const value = Math.sin((row + 1) * 12.9898 + (column + 1) * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

// What is being dragged. line: where it would drop, null at its own place
type Drag = { type: 'row' | 'column'; from: number; to: number; line: number | null };

// A press becomes a drag after this distance (px), so that a click stays a click
const DRAG_START = 5;
// Dragging at this distance (px) of an edge scrolls, up to this speed (px per frame)
const SCROLL_EDGE = 48;
const SCROLL_SPEED = 12;

// Narrowest width of a resized column, and step of the arrows (px)
const MIN_WIDTH = 56;
const WIDTH_STEP = 10;
// A column shown once the others have a fixed width
const NEW_WIDTH = 150;
// Speed of a column that grows at the end of the table, under a still pointer (px per frame)
const GROW_SPEED = 4;
// Widths of the handle, arrow and checkbox columns until they are measured
const TOOL_WIDTHS: Record<string, number> = { order: 36, details: 36, selection: 30 };

const scrollSpeed = (at: number, start: number, end: number): number => {
  const over =
    at < start + SCROLL_EDGE ? at - start - SCROLL_EDGE : Math.max(0, at - end + SCROLL_EDGE);
  // Whole pixels: the browser rounds the others down, which is faster to one side
  return Math.sign(over) * Math.ceil(Math.min(1, Math.abs(over) / SCROLL_EDGE) * SCROLL_SPEED);
};

const moveItem = <T>(items: readonly T[], from: number, to: number): T[] => {
  const moved = [...items];
  moved.splice(to, 0, ...moved.splice(from, 1));
  return moved;
};

// [virtualScroll]: rows kept above and below the visible ones, and rows drawn before the table is
// measured
const OVERSCAN = 8;
// They change by groups of this size, not at each row
const ROW_STEP = 4;
const FIRST_ROWS = 20;
// Wait after the last change of a filter before asking the server (ms)
const QUERY_DELAY = 300;

// Table described by its columns: [config] says what each one shows (field, title, icon, type),
// [data] holds the rows. Scrolls sideways when it doesn't fit.
@Component({
  selector: 'm-table',
  imports: [
    NgTemplateOutlet,
    UiTranslatePipe,
    ButtonComponent,
    CheckboxComponent,
    EmptyComponent,
    PaginatorComponent,
    PopoverComponent,
    RadioComponent,
    SkeletonComponent,
    TableFilterComponent,
    TagComponent,
  ],
  templateUrl: './table.component.html',
  styleUrls: ['../../shared/base.scss', './table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableComponent {
  readonly config = input.required<TableColumn[]>();
  readonly data = input<readonly unknown[] | null | undefined>([]);
  // Any component in a column, written in a template of the page:
  // <m-table [cells]="{ stock: stockCell }" ... />
  // <ng-template #stockCell let-value let-row="row"><app-stock [value]="value" /></ng-template>
  readonly cells = input<TableCells>({});
  // Columns with an asterisk after their title, by field. m-editable-table gives its required ones
  readonly requiredFields = input<readonly string[]>([]);
  // Field identifying a row, so that its elements are kept when the data changes
  readonly rowKey = input('id');
  // Accessible name of the table
  readonly ariaLabel = input('');
  // Tints every other row
  readonly striped = input(false, { transform: booleanAttribute });
  // Skeletons in the cells. The table keeps its rows, or shows [loadingRows] of them without any
  readonly loading = input(false, { transform: booleanAttribute });
  // By default 5, or the rows of a page with [paginator]
  readonly loadingRows = input<number | null>(null);
  // Shown without rows, "No results" by default
  readonly emptyTitle = input('common.noResults');
  readonly emptyIcon = input('mi mi-search-1');
  // Pagination under the table: true, or its options, e.g. { rowsPerPageOptions: [10, 20, 50] }
  readonly paginator = input(null, {
    transform: (value: TablePaginator | boolean | '' | null | undefined): TablePaginator | null =>
      value === '' || value === true ? {} : value || null,
  });
  // Index of the first row of the page, and rows per page
  readonly first = model(0);
  readonly rows = model(10);
  // Rows of the whole list when [data] only has the ones of the page, e.g. sent by a server:
  // load the next ones on (pageChange). Not set: [data] has them all
  readonly totalRecords = input<number | null>(null);
  readonly pageChange = output<PageChange>();
  // Order of the rows, from the click on a title of a [sortable] column: up, down, then none.
  // With Shift (or Ctrl), the column is added to the ones already sorted
  readonly sort = model<TableSort[]>([]);
  // Value of each filtered column, by field. See TableFilter
  readonly filters = model<TableFilters>({});
  // Keeps the rows with these words in any column, e.g. from a m-search-input
  readonly search = input('');
  // With [totalRecords], the server sorts, filters and searches: everything to ask it, sent when the
  // page, the sort or a filter changes. (pageChange) is then not needed
  readonly query = output<TableQuery>();
  // Highest the table gets, e.g. '400px' or '60vh': its rows scroll under the header
  readonly scrollHeight = input('');
  // Only draws the visible rows, for thousands of them. They all take [rowHeight] px, on one line.
  // Needs [scrollHeight] (400px without). Without details nor handles to move the rows
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly rowHeight = input(48, { transform: numberAttribute });
  // 'multiple': checkboxes, one in the header for all the rows found. 'single': radios, for one row or
  // none. A click on the row selects it too, unless [clickable]. Null: no selection
  readonly selectionMode = input<'single' | 'multiple' | null>(null);
  // Selected rows: an array with 'multiple', a row or null with 'single'
  readonly selection = model<any>(null);
  // The rows send (rowClick), also with Enter. Not when the click is on a button, a link or a field
  readonly clickable = input(false, { transform: booleanAttribute });
  readonly rowClick = output<TableRowClick>();
  // 'single': opening a row closes the others
  readonly expandMode = input<'single' | 'multiple'>('multiple');
  // [rowKey] of the open rows
  readonly expanded = model<readonly unknown[]>([]);
  // Handle at the start of the rows, to drag them or to move them with the up and down arrows.
  // The table shows the new order by itself, until [data] changes. Not while it is sorted or filtered
  readonly reorderableRows = input(false, { transform: booleanAttribute });
  readonly rowReorder = output<TableRowReorder>();
  // The columns move by their header, or with Ctrl (or Alt) and the left and right arrows. Not the
  // frozen ones, and none goes past them. Shown by the table itself too, until [config] changes
  readonly reorderableColumns = input(false, { transform: booleanAttribute });
  readonly columnReorder = output<TableColumnReorder>();
  // The columns get wider or narrower by the edge of their header, or with the left and right arrows
  // on it. A double click (or Enter) fits the content. The other columns keep their width: the table
  // scrolls when it gets too wide, and its last column takes the room left
  readonly resizableColumns = input(false, { transform: booleanAttribute });
  readonly columnResize = output<TableColumnResize>();
  // Puts together the rows with the same value of this field, under a title that opens and closes them.
  // The groups come in the order of their first row: [sort] moves them. Not with [virtualScroll]
  readonly groupBy = input('');
  // Values of the closed groups
  readonly collapsedGroups = model<readonly unknown[]>([]);
  // The [config] totals under each group too
  readonly groupTotals = input(false, { transform: booleanAttribute });
  // Totals of the whole list by field, when [data] only has a page of it
  readonly totals = input<Record<string, unknown> | null>(null);
  // Fields of the columns not shown
  readonly hiddenColumns = model<readonly string[]>([]);
  // Button above the table to pick the columns. See also openColumns()
  readonly columnChooser = input(false, { transform: booleanAttribute });
  // Keeps the sort, the filters, the rows per page, the closed groups, and the order, the widths and
  // the choice of the columns in the browser, under this name. Another one for each table
  readonly stateKey = input('');
  // 'session': until the tab is closed
  readonly stateStorage = input<'local' | 'session'>('local');
  // Locale of the numbers and dates (e.g. 'fr-TN'), the app's language by default
  readonly locale = input('');

  // [data] and [config], in the order given by the user
  private readonly orderedData = linkedSignal(() => this.data());
  private readonly savedOrder = signal<string[] | null>(null);
  private readonly savedWidths = signal<Record<string, number> | null>(null);
  private readonly allColumns = linkedSignal(() => arrange(this.config(), this.savedOrder()));
  // The ones shown, one at least
  protected readonly columns = computed(() => {
    const all = this.allColumns();
    const shown = all.filter((column) => !this.isHidden(column));
    return shown.length === all.length ? all : shown.length ? shown : all.slice(0, 1);
  });

  private readonly injector = inject(Injector);
  private readonly language = inject(LanguageService);
  private readonly customCells = contentChildren(TableCellDirective);
  private readonly expand = contentChild(TableExpandDirective);
  protected readonly groupTemplate = contentChild(TableGroupDirective);
  protected readonly details = computed(() => (this.virtualScroll() ? undefined : this.expand()));
  // Column of the handles
  protected readonly handles = computed(() => this.reorderableRows() && !this.virtualScroll());

  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly heads = viewChildren<ElementRef<HTMLElement>>('head');
  private readonly rowElements = viewChildren<ElementRef<HTMLElement>>('rowElement');
  // Measured in the browser: widths of the columns and of the visible part of the table
  private readonly widths = signal<number[]>([]);
  private readonly visibleWidth = signal(0);
  // Columns are hidden on this side: the frozen ones cast a shadow over them
  protected readonly hiddenLeft = signal(false);
  protected readonly hiddenRight = signal(false);
  // Reached with Tab when there is something to scroll, to do it with the arrows
  protected readonly scrollable = computed(
    () => !!this.maxHeight() || this.hiddenLeft() || this.hiddenRight(),
  );
  // Height of the visible part and of the header, and first row under the top edge
  private readonly visibleHeight = signal(0);
  protected readonly headHeight = signal(0);
  private readonly topRow = signal(0);
  protected readonly maxHeight = computed(
    () => this.scrollHeight() || (this.virtualScroll() ? '400px' : null),
  );

  constructor() {
    afterRenderEffect((onCleanup) => {
      const elements = this.heads().map((head) => head.nativeElement);
      const scroller = this.scroller().nativeElement;
      const observer = new ResizeObserver(() => {
        this.widths.set(elements.map((element) => element.getBoundingClientRect().width));
        // The columns that [virtualScroll] sized share the new room
        if (this.autoSized && untracked(this.visibleWidth) !== scroller.clientWidth) {
          this.autoSized = false;
          this.sizes.set(null);
        }
        this.visibleWidth.set(scroller.clientWidth);
        this.visibleHeight.set(scroller.clientHeight);
        this.headHeight.set(elements[0]?.offsetHeight ?? 0);
        this.onScroll();
      });
      for (const element of [scroller, ...elements]) observer.observe(element);
      onCleanup(() => observer.disconnect());
    });

    // The rows come and go with [virtualScroll]: without this, the columns would follow their content
    afterRenderEffect(() => {
      if (!this.virtualScroll() || this.sizes() || !this.columns().length) return;
      if (!this.shown().length || this.shown()[0].placeholder) return;
      this.holdSizes();
      this.autoSized = true;
    });

    // Other rows: back to the first page, and to the top
    let known: unknown[] | null = null;
    effect(() => {
      const asked = [this.sort(), this.filters(), this.search()];
      const changed = known?.some((value, i) => value !== asked[i]);
      known = asked;
      if (!changed) return;
      // Not while the page is being drawn: the parent may already have read [(first)]
      queueMicrotask(() => {
        if (this.destroyed) return;
        this.first.set(0);
        this.scroller().nativeElement.scrollTop = 0;
      });
    });

    // The places of a drag are lost when the table changes under it
    effect(() => {
      this.shown();
      this.columns();
      this.loading();
      this.reorderableRows();
      this.reorderableColumns();
      untracked(() => this.drag.set(null));
    });
    // Once in the browser: the server doesn't know the saved state
    afterNextRender(() => this.restoreState());
    effect(() => {
      const state = this.state();
      const key = this.stateKey();
      if (!key || !this.restored()) return;
      try {
        this.storage()?.setItem(key, JSON.stringify(state));
      } catch {
        // Full, or forbidden by the browser: the table works without
      }
    });

    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      clearTimeout(this.queryTimer);
      this.endGesture?.();
    });
  }

  // By column index, null for the ones that scroll
  protected readonly frozen = computed((): (Frozen | null)[] => {
    const widths = this.widths();
    const sides = this.columns().map(({ frozen }) => (frozen === true ? 'left' : frozen || null));
    const total = sides.reduce((sum, side, i) => sum + (side ? (widths[i] ?? 0) : 0), 0);
    if (total > this.visibleWidth() * MAX_FROZEN_SHARE) return sides.map(() => null);
    // Next to the previous frozen columns of the same side
    const before = (side: 'left' | 'right', index: number) =>
      sides.reduce(
        (sum, other, i) =>
          other === side && (side === 'left' ? i < index : i > index)
            ? sum + (widths[i] ?? 0)
            : sum,
        0,
      );
    return sides.map((side, i) =>
      side
        ? {
            side,
            offset: before(side, i),
            edge: i === (side === 'left' ? sides.lastIndexOf('left') : sides.indexOf('right')),
          }
        : null,
    );
  });

  protected onScroll() {
    const { scrollLeft, scrollTop, scrollWidth, clientWidth } = this.scroller().nativeElement;
    const row = this.virtualScroll() ? scrollTop / this.rowHeight() : 0;
    this.topRow.set(Math.floor(row / ROW_STEP) * ROW_STEP);
    this.hiddenLeft.set(scrollLeft > 0);
    this.hiddenRight.set(scrollLeft + clientWidth < scrollWidth - 1);
  }

  protected readonly templates = computed(
    () =>
      new Map<string, TemplateRef<any> | null | undefined>([
        ...Object.entries(this.cells()),
        ...this.customCells().map((cell) => [cell.mTableCell(), cell.template] as const),
      ]),
  );

  // One formatter per column (they are slow to create), null for the columns without
  private readonly formatters = computed(() => {
    const locale = this.usedLocale();
    return this.columns().map((column) => columnFormatter(column, locale));
  });
  private readonly usedLocale = computed(() => this.locale() || this.language.current());

  private destroyed = false;
  private readonly translate = (key: string) => this.language.t(key);

  // The server sorts and filters
  private readonly remote = computed(() => this.totalRecords() !== null);

  // Filters that keep some rows out, with their column
  private readonly activeFilters = computed(() => {
    const filters = this.filters();
    return this.allColumns().filter(({ field }) => !isFilterEmpty(filters[field]));
  });

  // Text of each row for [search]: what its cells show, and the numbers as they are.
  // Only read, so only made, once there is a search
  private readonly searchTexts = computed(() => {
    const columns = this.columns();
    const formatters = this.formatters();
    return (this.orderedData() ?? []).map((row) =>
      searchable(
        columns
          .map((column, i) => {
            const value = read(row, column.field);
            if (value === null || value === undefined) return '';
            if (column.type === 'image' || column.type === 'boolean') return '';
            if (column.type === 'tag') return tagLabels(value, column, this.translate).join(' ');
            const format = formatters[i];
            if (!format) return String(value);
            return column.type === 'date' ? format(value) : `${format(value)} ${value}`;
          })
          .join('\n'),
      ).replace(/[^\S\n]+/g, ' '),
    );
  });

  // Rows that go through the search and the filters, in the order of the sort, with their place
  // in [data]
  private readonly sorted = computed((): { row: unknown; index: number }[] => {
    let items = (this.orderedData() ?? []).map((row, index) => ({ row, index }));
    if (this.remote()) return items;
    const words = searchable(this.search()).split(/\s+/).filter(Boolean);
    if (words.length) {
      const texts = this.searchTexts();
      items = items.filter(({ index }) => words.every((word) => texts[index].includes(word)));
    }
    const filters = this.filters();
    for (const column of this.activeFilters()) {
      const test = filterTest(column, filters[column.field]);
      items = items.filter(({ row }) => test(row));
    }
    const sort = this.sort();
    if (!sort.length) return items;
    return sortRows(items, sort, this.allColumns(), this.usedLocale(), this.translate);
  });

  // By value, in the order of their first row. Null without [groupBy]
  private readonly groups = computed((): Map<unknown, Group> | null => {
    const field = this.virtualScroll() ? '' : this.groupBy();
    if (!field) return null;
    const column = this.allColumns().find((other) => other.field === field);
    const format = column ? columnFormatter(column, this.usedLocale()) : null;
    const groups = new Map<unknown, Group>();
    for (const item of this.sorted()) {
      const value = read(item.row, field) ?? null;
      const key = this.groupKey(value);
      let group = groups.get(key);
      if (!group) {
        const label = this.groupLabel(value, column, format);
        const context = { $implicit: value, label, rows: [], count: 0 };
        groups.set(key, (group = { key, label, items: [], context }));
      }
      group.items.push(item);
      group.context.rows.push(item.row);
      group.context.count++;
    }
    return groups;
  });

  // A date or a list is another object in each row: compared by its text
  private groupKey(value: unknown): unknown {
    if (value === '') return null;
    return value instanceof Date ? value.toISOString() : Array.isArray(value) ? value.join() : value;
  }

  private groupLabel(
    value: unknown,
    column: TableColumn | undefined,
    format: ((value: unknown) => string) | null,
  ): string {
    if (this.groupKey(value) === null) return this.translate('table.noGroup');
    if (column?.type === 'tag') return tagLabels(value, column, this.translate).join(', ');
    if (typeof value === 'boolean') return this.translate(value ? 'common.yes' : 'common.no');
    return (format?.(value) || this.translate(String(value))) ?? '';
  }

  private readonly found = computed(() => {
    const groups = this.groups();
    return groups ? [...groups.values()].flatMap(({ items }) => items) : this.sorted();
  });

  protected isGroupOpen({ key }: Group): boolean {
    return !this.collapsedGroups().includes(key);
  }

  protected toggleGroup(group: Group) {
    const { key } = group;
    const closed = this.collapsedGroups();
    this.collapsedGroups.set(
      this.isGroupOpen(group) ? [...closed, key] : closed.filter((other) => other !== key),
    );
  }

  // ---- Totals

  // Text of each column, null when none has a total
  protected readonly footer = computed(() => {
    const totals = this.totals();
    const columns = this.columns();
    if (!columns.some(({ total, field }) => total || totals?.[field] !== undefined)) return null;
    return this.totalTexts(
      this.found().map(({ row }) => row),
      totals,
    );
  });

  protected totalTexts(rows: unknown[], given: Record<string, unknown> | null = null): string[] {
    const formatters = this.formatters();
    return this.columns().map((column, i) => {
      const value = given?.[column.field] ?? columnTotal(column, rows);
      return totalText(column, value, formatters[i], this.usedLocale());
    });
  }

  protected readonly showGroupTotals = computed(
    () => this.groupTotals() && this.columns().some(({ total }) => total),
  );

  // ---- Choice of the columns

  private isHidden({ field, hideable }: TableColumn): boolean {
    return hideable !== false && this.hiddenColumns().includes(field);
  }

  protected readonly choices = computed(() => {
    const shown = this.columns();
    return this.allColumns()
      .filter(({ hideable }) => hideable !== false)
      .map((column) => {
        const on = shown.includes(column);
        return { column, shown: on, locked: on && shown.length === 1 };
      });
  });

  // List of the columns to show, under the element of the event: for a button of the page
  openColumns(event: Event) {
    this.columnsPopover().toggle(event);
  }

  protected toggleColumn({ field }: TableColumn, shown: boolean) {
    const others = this.hiddenColumns().filter((other) => other !== field);
    this.hiddenColumns.set(shown ? others : [...others, field]);
  }

  // ---- Export

  exportCsv({ separator, ...options }: TableCsvOptions = {}) {
    const { columns, rows } = this.exported(options);
    // The mark at the start tells Excel that the accents are in UTF-8
    const text = `\ufeff${toCsv(columns, rows, separator)}`;
    this.download(options, 'csv', text, 'text/csv;charset=utf-8');
  }

  // An .xlsx workbook: numbers and dates keep their type
  exportExcel({ sheetName, ...options }: TableExcelOptions = {}) {
    const { columns, rows } = this.exported(options);
    this.download(
      options,
      'xlsx',
      toXlsx(columns, rows, sheetName),
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  }

  private download(options: TableExportOptions, extension: string, file: BlobPart, type: string) {
    const name = options.filename || this.ariaLabel() || 'table';
    const page = this.scroller().nativeElement.ownerDocument;
    downloadFile(page, `${name.replace(/[\\/:*?"<>|]/g, ' ')}.${extension}`, file, type);
  }

  private exported({ rows = 'all', hiddenColumns }: TableExportOptions) {
    const columns = (hiddenColumns ? this.allColumns() : this.columns()).filter(
      ({ exportable }) => exportable !== false,
    );
    const selection = this.selection() ?? [];
    const items: unknown[] =
      rows === 'selected'
        ? Array.isArray(selection)
          ? selection
          : [selection]
        : (rows === 'page' ? this.page() : this.found()).map(({ row }) => row);
    return {
      columns: columns.map(
        (column): TableExportColumn => ({
          title: this.translate(column.title) || column.field,
          currency: column.type === 'currency' ? column.currency : undefined,
        }),
      ),
      rows: items.map((row) => columns.map((column) => this.exportedCell(row, column))),
    };
  }

  private exportedCell(row: unknown, column: TableColumn): TableExportCell {
    if (column.exportValue) return column.exportValue(row);
    const value = read(row, column.field);
    if (value === null || value === undefined || value === '') return null;
    switch (column.type) {
      case 'number':
      case 'currency':
        return Number.isFinite(Number(value)) ? Number(value) : String(value);
      case 'date': {
        const date = new Date(value as string);
        return Number.isNaN(date.getTime()) ? String(value) : date;
      }
      case 'boolean':
        return this.translate(value ? 'common.yes' : 'common.no');
      case 'tag':
        return tagLabels(value, column, this.translate).join(', ');
      default:
        return typeof value === 'number' || value instanceof Date ? value : String(value);
    }
  }

  // ---- Saved state

  private readonly restored = signal(false);
  private initialState?: TableState;

  private readonly state = computed((): TableState => ({
    sort: this.sort(),
    filters: this.filters(),
    rows: this.rows(),
    hidden: [...this.hiddenColumns()],
    collapsed: [...this.collapsedGroups()],
    order: this.savedOrder(),
    widths:
      this.resized() && this.sizes()
        ? Object.fromEntries(this.allColumns().map((column) => [column.field, this.sizeOf(column)]))
        : this.savedWidths(),
  }));

  private storage(): Storage | undefined {
    const view = this.scroller().nativeElement.ownerDocument.defaultView;
    return this.stateStorage() === 'session' ? view?.sessionStorage : view?.localStorage;
  }

  private restoreState() {
    if (!this.stateKey()) return;
    this.initialState = this.state();
    try {
      const saved = JSON.parse(this.storage()?.getItem(this.stateKey()) ?? 'null');
      if (saved && typeof saved === 'object') this.applyState({ ...this.initialState, ...saved });
    } catch {
      // Not readable, or forbidden by the browser: starts without
    }
    this.restored.set(true);
  }

  private applyState(state: TableState) {
    const asked = JSON.stringify([this.sort(), this.filters(), this.rows()]);
    if (Array.isArray(state.sort)) this.sort.set(state.sort);
    if (state.filters && typeof state.filters === 'object') this.filters.set(state.filters);
    if (this.paginator() && state.rows > 0) this.rows.set(state.rows);
    if (Array.isArray(state.hidden)) this.hiddenColumns.set(state.hidden);
    if (Array.isArray(state.collapsed)) this.collapsedGroups.set(state.collapsed);
    this.savedOrder.set(Array.isArray(state.order) ? state.order : null);
    this.savedWidths.set(state.widths ?? null);
    this.sizes.set(this.givenSizes());
    this.resized.set(false);
    // The page that the app loaded is not the one of this state
    if (JSON.stringify([this.sort(), this.filters(), this.rows()]) !== asked) this.ask();
  }

  // Back to the sort, the filters and the columns that the page gives
  resetState() {
    if (!this.initialState) return;
    this.first.set(0);
    this.applyState({ ...this.initialState, order: null, widths: null });
    this.allColumns.set(this.config());
  }

  protected readonly filtering = computed(
    () => !!this.activeFilters().length || !!this.search().trim(),
  );
  // A row can't be put somewhere in an order that is not the one of [data]
  protected readonly canMoveRows = computed(
    () =>
      this.handles() &&
      !this.loading() &&
      !this.sort().length &&
      !this.filtering() &&
      !this.groups(),
  );

  protected sortOf(column: TableColumn): 'asc' | 'desc' | null {
    return this.sort().find(({ field }) => field === column.field)?.direction ?? null;
  }

  // Place of the column among the sorted ones, when there are several
  protected sortRank(column: TableColumn): number | null {
    const sort = this.sort();
    const index = sort.findIndex(({ field }) => field === column.field);
    return sort.length > 1 && index >= 0 ? index + 1 : null;
  }

  protected toggleSort(column: TableColumn, event: MouseEvent) {
    const { field } = column;
    const before = this.sortOf(column);
    const next: TableSort[] =
      before === 'desc' ? [] : [{ field, direction: before ? 'desc' : 'asc' }];
    const several = event.shiftKey || event.ctrlKey || event.metaKey;
    const sort = this.sort();
    if (!several) this.sort.set(next);
    else if (!before) this.sort.set([...sort, ...next]);
    // Keeps its place among the others
    else this.sort.set(sort.flatMap((other) => (other.field === field ? next : [other])));
    this.first.set(0);
    this.ask();
  }

  // Column whose filter is open
  private readonly filterField = signal('');
  protected readonly filterColumn = computed(() =>
    this.columns().find(({ field }) => field === this.filterField()),
  );
  private readonly filterPopover = viewChild.required<PopoverComponent>('filterPopover');
  private readonly columnsPopover = viewChild.required<PopoverComponent>('columnsPopover');

  protected canFilter(column: TableColumn): boolean {
    return !!column.filterable && column.type !== 'image';
  }

  protected isFiltered(column: TableColumn): boolean {
    return !isFilterEmpty(this.filters()[column.field]);
  }

  protected isFilterOpen(column: TableColumn): boolean {
    return this.filterPopover().open() && this.filterField() === column.field;
  }

  protected openFilter(column: TableColumn, event: Event) {
    const popover = this.filterPopover();
    const wasOpen = this.isFilterOpen(column);
    popover.hide();
    if (wasOpen) return;
    this.filterField.set(column.field);
    popover.show(event);
  }

  // Tags to pick in the filter: the ones of the column, or the ones of the rows
  protected readonly filterOptions = computed(() => {
    const column = this.filterColumn();
    if (column?.type !== 'tag') return [];
    const values = column.tags
      ? Object.keys(column.tags)
      : new Set(
          (this.data() ?? [])
            .flatMap((row) => read(row, column.field) as unknown)
            .filter((value) => value !== null && value !== undefined && value !== '')
            .map(String),
        );
    return [...values].map((value) => ({ value, label: column.tags?.[value]?.label || value }));
  });

  protected setFilter(column: TableColumn, filter: TableFilter | null) {
    const { [column.field]: _, ...others } = this.filters();
    this.filters.set(
      filter === null || isFilterEmpty(filter) ? others : { ...others, [column.field]: filter },
    );
    this.first.set(0);
    this.ask(QUERY_DELAY);
  }

  private queryTimer?: ReturnType<typeof setTimeout>;

  private ask(delay = 0) {
    if (!this.remote()) return;
    clearTimeout(this.queryTimer);
    const send = () =>
      this.query.emit({
        first: this.first(),
        rows: this.rows(),
        sort: this.sort(),
        filters: this.filters(),
      });
    if (delay) this.queryTimer = setTimeout(send, delay);
    else send();
  }

  protected changePage(event: PageChange) {
    this.pageChange.emit(event);
    this.ask();
  }

  // Kept while loading, so that the pagination stays even if [data] is emptied
  protected readonly total = linkedSignal<{ total: number; loading: boolean }, number>({
    source: () => ({
      total: this.totalRecords() ?? this.found().length,
      loading: this.loading(),
    }),
    computation: ({ total, loading }, previous) => (loading && !total && previous?.value) || total,
  });

  // Place of the first row of [data] in the whole list
  private readonly pageStart = computed(() =>
    this.paginator() && !this.remote() ? this.first() : 0,
  );

  private readonly page = computed(() => {
    const found = this.found();
    const start = this.pageStart();
    return this.paginator() ? found.slice(start, start + this.rows()) : found;
  });

  // Rows of the page to draw: all of them, or with [virtualScroll] the ones around the visible part
  private readonly range = computed(
    () => {
      const total = this.page().length;
      if (!this.virtualScroll()) return { start: 0, end: total };
      const height = this.visibleHeight();
      const count =
        (height ? Math.ceil(height / this.rowHeight()) : FIRST_ROWS) + ROW_STEP + 2 * OVERSCAN;
      const start = Math.max(0, Math.min(this.topRow() - OVERSCAN, total - count));
      return { start, end: Math.min(total, start + count) };
    },
    { equal: (a, b) => a.start === b.start && a.end === b.end },
  );

  // Heights of the rows left out above and below
  protected readonly gaps = computed(() => {
    const { start, end } = this.range();
    return {
      top: start * this.rowHeight(),
      bottom: (this.page().length - end) * this.rowHeight(),
    };
  });

  private readonly items = computed((): Row[] => {
    const columns = this.columns();
    const formatters = this.formatters();
    const { start, end } = this.range();
    const before = this.pageStart() + start;
    const groups = this.groups();
    const groupOf = (item: { row: unknown } | undefined) =>
      item && groups?.get(this.groupKey(read(item.row, this.groupBy()) ?? null));
    return this.page().slice(start, end).map((item, i, page) => {
      const { row, index } = item;
      const group = groupOf(item);
      return {
        row,
        index,
        position: before + i,
        key: read(row, this.rowKey()) ?? index,
        cells: columns.map((column, i) => this.cell(row, column, formatters[i])),
        // Again at the top of the next page
        starts: group && groupOf(page[i - 1]) !== group ? group : undefined,
        ends: group?.items.at(-1) === item ? group : undefined,
        hidden: !!group && !this.isGroupOpen(group),
      };
    });
  });

  // While loading, the rows stay even if [data] is emptied
  protected readonly shown = linkedSignal<{ rows: Row[]; loading: boolean; count: number }, Row[]>({
    source: () => ({
      rows: this.items(),
      loading: this.loading(),
      count: this.loadingRows() ?? (this.paginator() ? this.rows() : 5),
    }),
    computation: ({ rows, loading, count }, previous) => {
      if (!loading || rows.length) return rows;
      if (previous?.value.length && !previous.value[0].placeholder) return previous.value;
      return Array.from({ length: count }, (_, key) => ({
        row: null,
        index: key,
        position: key,
        key,
        cells: this.columns().map(() => ({ value: null, empty: true, text: '', tags: [] })),
        placeholder: true,
      }));
    },
  });

  // Size of a skeleton: the shape of what the column shows, with a random width
  protected skeletonOf(column: TableColumn, row: number, index: number) {
    if (column.type === 'image') {
      const size = 'var(--m-table-image-size)';
      return { width: size, height: size };
    }
    if (column.type === 'boolean') return { width: '16px', height: '16px' };
    return {
      width: `${Math.round(40 + random(row, index) * 55)}%`,
      height: column.type === 'tag' ? '20px' : '12px',
    };
  }

  // Room of a cell that has no content yet
  protected spacerOf(column: TableColumn, row: number, index: number): Record<string, string> {
    if (column.type === 'image') {
      const size = 'var(--m-table-image-size)';
      return { width: size, height: size };
    }
    if (column.type === 'boolean') return { width: '16px' };
    return { width: `${Math.round(40 + random(row, index) * 40)}px` };
  }

  // The ones of the handles, of the arrows, and of the checkboxes or radios
  protected readonly toolCount = computed(
    () => (this.handles() ? 1 : 0) + (this.details() ? 1 : 0) + (this.selectionMode() ? 1 : 0),
  );
  protected readonly columnCount = computed(() => this.columns().length + this.toolCount());

  protected readonly pressable = computed(() => this.clickable() || !!this.selectionMode());

  // What tells the rows apart: their key, or themselves without any
  private idOf(row: unknown): unknown {
    return read(row, this.rowKey()) ?? row;
  }

  private readonly uid = `m-table-${nextId++}`;
  protected readonly radioName = this.uid;
  protected readonly rowHintId = `${this.uid}-row-hint`;
  protected readonly columnHintId = `${this.uid}-column-hint`;
  protected readonly titleId = `${this.uid}-title-`;

  private readonly selectedIds = computed(() => {
    const selection = this.selection();
    if (!this.selectionMode() || selection === null || selection === undefined) return new Set();
    return new Set((Array.isArray(selection) ? selection : [selection]).map((r) => this.idOf(r)));
  });

  // Checkbox of the header: for every row found, on all the pages
  protected readonly foundCount = computed(() => this.found().length);
  protected readonly selectedCount = computed(() => {
    const ids = this.selectedIds();
    return ids.size ? this.found().filter(({ row }) => ids.has(this.idOf(row))).length : 0;
  });

  protected isSelected(row: unknown): boolean {
    return this.selectedIds().has(this.idOf(row));
  }

  protected toggleSelected(row: unknown) {
    const id = this.idOf(row);
    const selected = this.selectedIds().has(id);
    if (this.selectionMode() === 'single') {
      this.selection.set(selected ? null : row);
      return;
    }
    const rows: unknown[] = this.selection() ?? [];
    this.selection.set(selected ? rows.filter((r) => this.idOf(r) !== id) : [...rows, row]);
  }

  // Keeps the selected rows that are not shown: filtered out, or on another page of a server
  protected toggleAll(selected: boolean) {
    const data = this.found().map(({ row }) => row);
    const ids = new Set(data.map((row) => this.idOf(row)));
    const others = ((this.selection() ?? []) as unknown[]).filter((r) => !ids.has(this.idOf(r)));
    this.selection.set(selected ? [...others, ...data] : others);
  }

  protected isExpanded(item: Row): boolean {
    return !item.placeholder && this.expanded().includes(this.idOf(item.row));
  }

  protected toggleExpanded(item: Row) {
    const id = this.idOf(item.row);
    const others = this.expanded().filter((other) => other !== id);
    if (this.isExpanded(item)) this.expanded.set(others);
    else this.expanded.set(this.expandMode() === 'single' ? [id] : [...others, id]);
  }

  // With [clickable], only the checkbox or radio selects
  protected press(item: Row, event: Event) {
    if (!this.pressable() || this.loading()) return;
    const target = event.target as HTMLElement;
    if (event.type === 'keydown') {
      // Not from what is inside the row
      if (target !== event.currentTarget) return;
      event.preventDefault();
    } else if (target.closest('button, a, input, select, textarea, label, m-checkbox, m-radio, [role="button"]')) {
      return;
    }
    if (this.clickable()) this.rowClick.emit({ row: item.row, index: item.index, event });
    else this.toggleSelected(item.row);
  }

  // Width of each column by field (px), once one is resized. Null: the browser shares the room.
  // Starts again when the columns or their [width] change, but not their order
  private readonly sizes = linkedSignal<string, Record<string, number> | null>({
    source: () =>
      this.config()
        .map(({ field, width }) => `${field}:${width ?? ''}`)
        .sort()
        .join('|'),
    computation: () => untracked(() => this.givenSizes()),
  });
  // They come from [virtualScroll], not from the user
  private autoSized = false;
  // They come from the user
  private readonly resized = signal(false);

  // The ones of [stateKey], unless the columns are not the same any more, or of [config]
  private givenSizes(): Record<string, number> | null {
    const saved = this.savedWidths();
    const columns = this.config();
    if (saved && columns.every(({ field }) => Number(saved[field]) > 0)) return saved;
    // Widths kept from (columnResize)
    return columns.length && columns.every(({ width }) => /^[\d.]+px$/.test(width ?? ''))
      ? Object.fromEntries(columns.map(({ field, width }) => [field, parseFloat(width!)]))
      : null;
  }

  // One shown after the others were resized has no size yet
  private sizeOf({ field, width }: TableColumn): number {
    const size = this.sizes()?.[field];
    return size ?? (/^[\d.]+px$/.test(width ?? '') ? parseFloat(width!) : NEW_WIDTH);
  }
  private readonly toolWidths = signal<Record<string, number>>({});
  // Index of the column being resized
  protected readonly resizing = signal<number | null>(null);
  protected readonly minWidth = MIN_WIDTH;

  protected readonly fixed = computed(
    () => (this.resizableColumns() || this.virtualScroll()) && !!this.sizes(),
  );

  // The last column, before the frozen ones, takes the room left
  private readonly filler = computed(() => {
    const columns = this.columns();
    const last = columns.map((column) => !column.frozen).lastIndexOf(true);
    return last < 0 ? columns.length - 1 : last;
  });

  // Under this width, the table scrolls
  protected readonly tableWidth = computed(() => {
    const sizes = this.sizes();
    if (!this.fixed() || !sizes) return null;
    const tools = [
      this.handles() && 'order',
      this.details() && 'details',
      this.selectionMode() && 'selection',
    ].filter((name) => !!name) as string[];
    return Math.floor(
      this.columns().reduce((sum, column) => sum + this.sizeOf(column), 0) +
        tools.reduce((sum, name) => sum + this.toolWidth(name)!, 0),
    );
  });

  protected widthOf(column: TableColumn, index: number): string | null {
    if (!this.fixed()) return column.width ?? null;
    return index === this.filler() ? null : `${this.sizeOf(column)}px`;
  }

  protected toolWidth(name: string): number | null {
    return this.fixed() ? (this.toolWidths()[name] ?? TOOL_WIDTHS[name]) : null;
  }

  protected currentWidth(index: number): number {
    return Math.round(this.widths()[index] ?? 0);
  }

  // From now on, the columns keep the width they have
  private holdSizes() {
    if (this.sizes()) return;
    const heads = this.heads().map(({ nativeElement }) => nativeElement);
    const tools = heads[0].parentElement!.querySelectorAll<HTMLElement>('[data-tool]');
    this.toolWidths.set(
      Object.fromEntries(
        Array.from(tools, (tool) => [tool.dataset['tool'], tool.getBoundingClientRect().width]),
      ),
    );
    // The room left in the last one goes to the columns that get wider, before the table scrolls
    const widths = heads.map((head) => head.getBoundingClientRect().width);
    const filler = this.filler();
    widths[filler] = Math.min(widths[filler], this.contentWidth(filler));
    this.sizes.set(
      Object.fromEntries(this.columns().map(({ field }, i) => [field, widths[i]])),
    );
  }

  private resizeTo(field: string, width: number) {
    this.autoSized = false;
    this.resized.set(true);
    this.sizes.update((sizes) => ({ ...sizes, [field]: Math.max(MIN_WIDTH, Math.round(width)) }));
  }

  private emitResize(field: string) {
    const sizes = this.sizes() ?? {};
    this.columnResize.emit({
      field,
      width: sizes[field],
      columns: this.allColumns().map((column) => ({
        ...column,
        width: `${Math.round(this.sizeOf(column) * 100) / 100}px`,
      })),
    });
  }

  // The edge of a column frozen on the right is its left one
  private edgeSign(index: number): number {
    return this.frozen()[index]?.side === 'right' ? -1 : 1;
  }

  protected startResize(event: PointerEvent, index: number) {
    // Not a drag of the column
    event.stopPropagation();
    if (event.button || !event.isPrimary) return;
    this.endGesture?.();
    const handle = event.currentTarget as HTMLElement;
    const page = handle.ownerDocument;
    const { field } = this.columns()[index];
    const start = this.heads()[index].nativeElement.getBoundingClientRect().width;
    const sign = this.edgeSign(index);
    const before = this.sizes();
    const listeners = new AbortController();
    const options = { signal: listeners.signal, capture: true };
    let moved = false;
    let point = event;
    let grown = 0;
    let frame = 0;

    const follow = () => {
      this.resizeTo(field, start + (point.clientX - event.clientX) * sign + grown);
    };
    // Past the end of the table (or of the screen), the column goes on growing and the table scrolls
    const grow = () => {
      frame = requestAnimationFrame(grow);
      const scroller = this.scroller().nativeElement;
      const edge = Math.min(
        scroller.getBoundingClientRect().right,
        page.documentElement.clientWidth,
      );
      if (!moved || this.frozen()[index] || point.clientX <= event.clientX) return;
      if (point.clientX < edge - 2) return;
      grown += GROW_SPEED;
      follow();
      scroller.scrollLeft += GROW_SPEED;
    };
    const end = () => {
      listeners.abort();
      cancelAnimationFrame(frame);
      this.resizing.set(null);
      this.endGesture = undefined;
    };
    this.endGesture = end;
    handle.setPointerCapture(event.pointerId);
    this.resizing.set(index);
    grow();

    page.addEventListener(
      'pointermove',
      (move) => {
        if (move.pointerId !== event.pointerId) return;
        if (!moved && move.clientX === event.clientX) return;
        moved = true;
        point = move;
        this.holdSizes();
        follow();
      },
      options,
    );
    page.addEventListener(
      'pointerup',
      (up) => {
        if (up.pointerId !== event.pointerId) return;
        end();
        if (moved) this.emitResize(field);
      },
      options,
    );
    const cancel = () => {
      end();
      this.sizes.set(before);
    };
    page.addEventListener(
      'pointercancel',
      (stop) => {
        if (stop.pointerId === event.pointerId) cancel();
      },
      options,
    );
    page.addEventListener(
      'keydown',
      (key) => {
        if (key.key !== 'Escape') return;
        // Only the resize, not the dialog around the table
        key.preventDefault();
        key.stopPropagation();
        cancel();
      },
      options,
    );
    page.addEventListener('selectstart', (select) => select.preventDefault(), options);
  }

  protected resizeByKey(event: KeyboardEvent, index: number) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const step = { ArrowLeft: -WIDTH_STEP, ArrowRight: WIDTH_STEP }[event.key];
    if (!step && event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    if (!step) {
      this.fitContent(index);
      return;
    }
    const { field } = this.columns()[index];
    const { width } = this.heads()[index].nativeElement.getBoundingClientRect();
    this.holdSizes();
    this.resizeTo(field, width + step * this.edgeSign(index));
    this.emitResize(field);
  }

  // As wide as its longest content on one line, up to the visible width of the table
  protected fitContent(index: number) {
    const { field } = this.columns()[index];
    const width = Math.min(this.contentWidth(index), this.scroller().nativeElement.clientWidth);
    this.holdSizes();
    this.resizeTo(field, width);
    this.emitResize(field);
  }

  private contentWidth(index: number): number {
    const head = this.heads()[index].nativeElement;
    const cells = this.rowElements().map(
      ({ nativeElement: row }) => row.children[(head as HTMLTableCellElement).cellIndex],
    );
    const contents = [head, ...cells]
      .map((cell) => cell?.querySelector<HTMLElement>(':scope > .title, :scope > .content'))
      .filter((content) => !!content);
    for (const { style } of contents) {
      style.width = style.maxWidth = 'max-content';
      style.whiteSpace = 'nowrap';
    }
    const width = Math.max(...contents.map((content) => content.getBoundingClientRect().width));
    for (const { style } of contents) style.width = style.maxWidth = style.whiteSpace = '';
    const { paddingLeft, paddingRight } = getComputedStyle(head);
    return Math.ceil(width + parseFloat(paddingLeft) + parseFloat(paddingRight)) + 1;
  }

  protected readonly drag = signal<Drag | null>(null);
  // Last move, read by the screen readers
  protected readonly lastMoved = signal<{
    type: Drag['type'];
    column: string;
    position: number;
    total: number;
  } | null>(null);
  // Removes the listeners of the current press
  private endGesture?: () => void;

  // Width taken by the frozen columns on each side of the scrolling ones
  protected readonly frozenWidths = computed(() => {
    const sums = { left: 0, right: 0 };
    this.frozen().forEach((frozen, i) => {
      if (frozen) sums[frozen.side] += this.widths()[i] ?? 0;
    });
    return sums;
  });

  // First and last places each column can take: the ones up to the next frozen columns.
  // Null when it can't move
  protected readonly columnRanges = computed((): ([number, number] | null)[] => {
    const columns = this.columns();
    if (!this.reorderableColumns() || this.loading()) return columns.map(() => null);
    return columns.map((column, i) => {
      if (column.frozen) return null;
      let first = i;
      let last = i;
      while (first > 0 && !columns[first - 1].frozen) first--;
      while (last < columns.length - 1 && !columns[last + 1].frozen) last++;
      return first < last ? [first, last] : null;
    });
  });

  private rangeOf(type: Drag['type'], index: number): [number, number] | null {
    if (type === 'column') return this.columnRanges()[index] ?? null;
    return this.canMoveRows() ? [0, this.shown().length - 1] : null;
  }

  protected isMoving(type: Drag['type'], index: number): boolean {
    const drag = this.drag();
    return drag?.type === type && drag.from === index;
  }

  protected startDrag(event: PointerEvent, type: Drag['type'], from: number) {
    if (event.button || !event.isPrimary || !this.rangeOf(type, from)) return;
    this.endGesture?.();
    const source = event.currentTarget as HTMLElement;
    const page = source.ownerDocument;
    const listeners = new AbortController();
    const options = { signal: listeners.signal, capture: true };
    let point = event;
    let started = false;
    let frame = 0;

    // On every frame rather than on every move: near an edge, the table scrolls under a still pointer
    const follow = () => {
      if (!this.drag()) return;
      this.scrollTo(point);
      this.dragTo(point);
      frame = requestAnimationFrame(follow);
    };
    const end = () => {
      listeners.abort();
      cancelAnimationFrame(frame);
      this.drag.set(null);
      this.endGesture = undefined;
    };
    this.endGesture = end;

    page.addEventListener(
      'pointermove',
      (move) => {
        if (move.pointerId !== event.pointerId) return;
        point = move;
        const distance = Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY);
        if (started || distance < DRAG_START) return;
        started = true;
        // Kept until the release, even after Escape: the click that follows goes to the source, not
        // to the row under the pointer
        source.setPointerCapture(event.pointerId);
        this.drag.set({ type, from, to: from, line: null });
        follow();
      },
      options,
    );
    page.addEventListener(
      'pointerup',
      (up) => {
        if (up.pointerId !== event.pointerId) return;
        this.dragTo(up);
        const to = this.drag()?.to ?? from;
        end();
        if (to !== from) this.move(type, from, to, true);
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
        // Only the drag, not the dialog around the table
        key.preventDefault();
        key.stopPropagation();
        this.drag.set(null);
      },
      options,
    );
    page.addEventListener('selectstart', (select) => select.preventDefault(), options);
    // With text already selected, the browser would drag it instead
    page.addEventListener('dragstart', (native) => native.preventDefault(), options);
  }

  // Finds the place under the pointer
  private dragTo({ clientX, clientY }: PointerEvent) {
    const drag = this.drag();
    const range = drag && this.rangeOf(drag.type, drag.from);
    if (!drag || !range) return;
    const scroller = this.scroller().nativeElement;
    const box = scroller.getBoundingClientRect();
    const isRow = drag.type === 'row';
    const [first, last] = range;
    const elements = (isRow ? this.rowElements() : this.heads())
      .slice(first, last + 1)
      .map((element) => element.nativeElement);
    if (!elements.length) return;

    // Start of each one, then the end of the last. The rows include their open details
    const edges = elements.map((element) => {
      const { top, left } = element.getBoundingClientRect();
      return isRow ? top : left;
    });
    edges.push(
      isRow
        ? elements[0].parentElement!.getBoundingClientRect().bottom
        : elements[elements.length - 1].getBoundingClientRect().right,
    );
    const at = isRow ? clientY : clientX;
    const slot = elements.filter((_, i) => (edges[i] + edges[i + 1]) / 2 < at).length;
    const to = first + slot - (first + slot > drag.from ? 1 : 0);

    // In the scrolled content. The line is 2px thick: centered, but inside at both ends
    const origin = isRow ? box.top - scroller.scrollTop : box.left - scroller.scrollLeft;
    const inside = slot === 0 ? 0 : slot === elements.length ? 2 : 1;
    const line = to === drag.from ? null : Math.round(edges[slot] - origin - inside);
    if (to !== drag.to || line !== drag.line) this.drag.set({ ...drag, to, line });
  }

  // Scrolls when the pointer is near an edge: the table sideways, the page (or what scrolls around
  // the table) up and down
  private scrollTo({ clientX, clientY }: PointerEvent) {
    const scroller = this.scroller().nativeElement;
    const box = scroller.getBoundingClientRect();
    const page = scroller.ownerDocument;
    if (this.drag()?.type === 'column') {
      const frozen = this.frozenWidths();
      const start = Math.max(0, box.left) + frozen.left;
      const end = Math.min(page.documentElement.clientWidth, box.right) - frozen.right;
      scroller.scrollLeft += scrollSpeed(clientX, start, end);
      return;
    }
    const root = page.scrollingElement ?? page.documentElement;
    let parent: Element = scroller;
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
    // The rows go under the header of a table with [scrollHeight]
    const head = parent === scroller ? this.headHeight() : 0;
    const top = parent === root ? 0 : Math.max(0, area.top + head);
    const bottom = Math.min(
      page.documentElement.clientHeight,
      parent === root ? Infinity : area.bottom,
    );
    const speed = scrollSpeed(clientY, top, bottom);
    // Only while the table goes on beyond the edge
    if (parent === scroller || (speed < 0 ? box.top < top : box.bottom > bottom)) {
      parent.scrollTop += speed;
    }
  }

  // The up and down arrows move a row, Ctrl (or Alt) and the left and right ones a column
  protected moveByKey(event: Event, type: Drag['type'], from: number) {
    const { key, ctrlKey, altKey } = event as KeyboardEvent;
    const isRow = type === 'row';
    if (!isRow && !ctrlKey && !altKey) return;
    const step =
      key === (isRow ? 'ArrowUp' : 'ArrowLeft')
        ? -1
        : key === (isRow ? 'ArrowDown' : 'ArrowRight')
          ? 1
          : 0;
    const range = this.rangeOf(type, from);
    if (!step || !range || this.drag()) return;
    // Also at the ends: neither a scroll, nor the previous page of the browser
    event.preventDefault();
    const to = from + step;
    if (to >= range[0] && to <= range[1]) this.move(type, from, to, false);
  }

  // from, to: places among the rows shown, or the columns
  private move(type: Drag['type'], from: number, to: number, byPointer: boolean) {
    let position = to;
    if (type === 'row') {
      const rows = this.shown();
      const data = moveItem(this.orderedData() ?? [], rows[from].index, rows[to].index);
      // [data] only has the rows of the page: the ones before are not in it
      const before = this.paginator() && this.totalRecords() !== null ? this.first() : 0;
      const dragIndex = before + rows[from].index;
      position = before + rows[to].index;
      this.orderedData.set(data);
      this.rowReorder.emit({ dragIndex, dropIndex: position, data: [...data] });
    } else {
      // Their places with the hidden ones
      const all = this.allColumns();
      const dragIndex = all.indexOf(this.columns()[from]);
      const dropIndex = all.indexOf(this.columns()[to]);
      const columns = moveItem(all, dragIndex, dropIndex);
      if (this.stateKey()) this.savedOrder.set(columns.map(({ field }) => field));
      this.allColumns.set(columns);
      this.columnReorder.emit({ dragIndex, dropIndex, columns: [...columns] });
    }
    const column = this.columns()[to];
    this.lastMoved.set({
      type,
      column: type === 'column' ? column.title || column.field : '',
      position: position + 1,
      total: type === 'row' ? this.total() : this.columns().length,
    });
    // An element can lose the focus when it moves in the page
    afterNextRender(
      () => {
        const element = (type === 'row' ? this.rowElements() : this.heads())[to]?.nativeElement;
        const target = type === 'row' ? element?.querySelector<HTMLElement>('.handle') : element;
        target?.focus({ preventScroll: true });
        // Separate from the focus, which doesn't scroll when the element already has it
        if (!byPointer) target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      },
      { injector: this.injector },
    );
  }

  protected alignOf(column: TableColumn): string {
    return (
      column.align ?? (column.type === 'number' || column.type === 'currency' ? 'right' : 'left')
    );
  }

  protected altOf(row: unknown, column: TableColumn): string {
    const field = column.type === 'image' ? column.altField : undefined;
    return field ? String(read(row, field) ?? '') : '';
  }

  private cell(
    row: unknown,
    column: TableColumn,
    format: ((value: unknown) => string) | null,
  ): Cell {
    const value = read(row, column.field);
    if (value === null || value === undefined || value === '') {
      return { value, empty: true, text: '', tags: [] };
    }
    if (column.type === 'tag') {
      const tags = (Array.isArray(value) ? value : [value]).map((item) => {
        const tag = column.tags?.[String(item)];
        return {
          label: tag?.label || String(item),
          variant: tag?.variant ?? 'neutral',
          icon: tag?.icon ?? '',
        };
      });
      return { value, empty: !tags.length, text: '', tags };
    }
    const text = format ? format(value) : String(value);
    return { value, empty: !text, text, tags: [] };
  }
}
