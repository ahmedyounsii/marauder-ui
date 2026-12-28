import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  Directive,
  ElementRef,
  inject,
  input,
  signal,
  TemplateRef,
  viewChild,
  viewChildren,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../services/language.service';
import { EmptyComponent } from '../empty/empty.component';
import { TagComponent, type TagDisplay, type TagSize, type TagVariant } from '../tag/tag.component';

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

// Context of a custom cell: let-value (the field's value), let-row="row"
export type TableCellContext = { $implicit: any; row: any };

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

type Cell = {
  value: unknown;
  // Nothing to show: a dash
  empty: boolean;
  text: string;
  tags: Required<TableTag>[];
};

// Place of a frozen column: distance to its side, and whether it borders the scrolling ones
type Frozen = { side: 'left' | 'right'; offset: number; edge: boolean };

// Frozen columns let go when they take more than this share of the table (small screens):
// there would be no room left to see the others
const MAX_FROZEN_SHARE = 2 / 3;

const read = (row: unknown, path: string): unknown =>
  path.split('.').reduce<any>((value, key) => value?.[key], row);

// Table described by its columns: [config] says what each one shows (field, title, icon, type),
// [data] holds the rows. Scrolls sideways when it doesn't fit.
@Component({
  selector: 'm-table',
  imports: [NgTemplateOutlet, TranslatePipe, EmptyComponent, TagComponent],
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableComponent {
  readonly config = input.required<TableColumn[]>();
  readonly data = input<readonly unknown[] | null | undefined>([]);
  // Field identifying a row, so that its elements are kept when the data changes
  readonly rowKey = input('id');
  // Accessible name of the table
  readonly ariaLabel = input('');
  // Tints every other row
  readonly striped = input(false, { transform: booleanAttribute });
  // Shown without rows, "No results" by default
  readonly emptyTitle = input('common.noResults');
  readonly emptyIcon = input('mi mi-search-1');
  // Locale of the numbers and dates (e.g. 'fr-TN'), the app's language by default
  readonly locale = input('');

  private readonly language = inject(LanguageService);
  private readonly customCells = contentChildren(TableCellDirective);

  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly heads = viewChildren<ElementRef<HTMLElement>>('head');
  // Measured in the browser: widths of the columns and of the visible part of the table
  private readonly widths = signal<number[]>([]);
  private readonly visibleWidth = signal(0);
  // Columns are hidden on this side: the frozen ones cast a shadow over them
  protected readonly hiddenLeft = signal(false);
  protected readonly hiddenRight = signal(false);

  constructor() {
    afterRenderEffect((onCleanup) => {
      const elements = this.heads().map((head) => head.nativeElement);
      if (!this.config().some((column) => column.frozen)) return;
      const scroller = this.scroller().nativeElement;
      const observer = new ResizeObserver(() => {
        this.widths.set(elements.map((element) => element.getBoundingClientRect().width));
        this.visibleWidth.set(scroller.clientWidth);
        this.onScroll();
      });
      for (const element of [scroller, ...elements]) observer.observe(element);
      onCleanup(() => observer.disconnect());
    });
  }

  // By column index, null for the ones that scroll
  protected readonly frozen = computed((): (Frozen | null)[] => {
    const widths = this.widths();
    const sides = this.config().map(({ frozen }) => (frozen === true ? 'left' : frozen || null));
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
    const { scrollLeft, scrollWidth, clientWidth } = this.scroller().nativeElement;
    this.hiddenLeft.set(scrollLeft > 0);
    this.hiddenRight.set(scrollLeft + clientWidth < scrollWidth - 1);
  }

  protected readonly templates = computed(
    () => new Map(this.customCells().map((cell) => [cell.mTableCell(), cell.template])),
  );

  // One formatter per column (they are slow to create), null for the columns without
  private readonly formatters = computed(() => {
    const locale = this.locale() || this.language.current();
    return this.config().map((column): ((value: any) => string) | null => {
      switch (column.type) {
        case 'number': {
          const format = new Intl.NumberFormat(locale, column.format);
          return (value) => (Number.isFinite(+value) ? format.format(+value) : '');
        }
        case 'currency': {
          const format = new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: column.currency,
          });
          return (value) => (Number.isFinite(+value) ? format.format(+value) : '');
        }
        case 'date': {
          const format = new Intl.DateTimeFormat(locale, column.format ?? { dateStyle: 'medium' });
          return (value) => {
            const date = new Date(value);
            return Number.isNaN(date.getTime()) ? '' : format.format(date);
          };
        }
        default:
          return null;
      }
    });
  });

  protected readonly rows = computed(() => {
    const columns = this.config();
    const formatters = this.formatters();
    return (this.data() ?? []).map((row, index) => ({
      row,
      key: read(row, this.rowKey()) ?? index,
      cells: columns.map((column, i) => this.cell(row, column, formatters[i])),
    }));
  });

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
