import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  numberAttribute,
  output,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { InputNumberComponent } from '../input-number/input-number.component';
import { SelectComponent } from '../select/select.component';

export type PageChange = {
  // Page now shown, from 0
  page: number;
  // Index of its first row
  first: number;
  // Rows per page
  rows: number;
  pageCount: number;
};

// Pages of a list, with the inputs and the behavior of the paginator of PrimeNG:
// <m-paginator [(first)]="first" [(rows)]="rows" [totalRecords]="120" (pageChange)="load($event)" />
// The page shows the rows from [first] to [first] + [rows]. [paginatorStart] and [paginatorEnd]
// place something on the left and on the right
@Component({
  selector: 'm-paginator',
  imports: [FormsModule, UiTranslatePipe, InputNumberComponent, SelectComponent],
  template: `
    <div class="start"><ng-content select="[paginatorStart]" /></div>

    @if (showCurrentPageReport()) {
      <span class="report" aria-live="polite">{{
        report(currentPageReportTemplate() || ('paginator.report' | mTranslate))
      }}</span>
    }

    @if (showFirstLastIcon()) {
      <button
        type="button"
        class="item"
        [disabled]="page() === 0"
        [attr.aria-label]="'paginator.first' | mTranslate"
        (click)="changePage(0)"
      >
        <i class="mi mi-chevrons-left" aria-hidden="true"></i>
      </button>
    }
    <button
      type="button"
      class="item"
      [disabled]="page() === 0"
      [attr.aria-label]="'paginator.previous' | mTranslate"
      (click)="changePage(page() - 1)"
    >
      <i class="mi mi-chevron-left" aria-hidden="true"></i>
    </button>

    @if (showPageLinks()) {
      @for (link of pageLinks(); track link) {
        <button
          type="button"
          class="item"
          [class.selected]="link === page()"
          [attr.aria-label]="'paginator.page' | mTranslate: { page: link + 1 }"
          [attr.aria-current]="link === page() ? 'page' : null"
          (click)="changePage(link)"
        >
          {{ link + 1 }}
        </button>
      }
    }

    <button
      type="button"
      class="item"
      [disabled]="page() >= pageCount() - 1"
      [attr.aria-label]="'paginator.next' | mTranslate"
      (click)="changePage(page() + 1)"
    >
      <i class="mi mi-chevron-right" aria-hidden="true"></i>
    </button>
    @if (showFirstLastIcon()) {
      <button
        type="button"
        class="item"
        [disabled]="page() >= pageCount() - 1"
        [attr.aria-label]="'paginator.last' | mTranslate"
        (click)="changePage(pageCount() - 1)"
      >
        <i class="mi mi-chevrons-right" aria-hidden="true"></i>
      </button>
    }

    @if (showJumpToPageDropdown()) {
      <m-select
        lazy
        [options]="pages()"
        [disabled]="!pageCount()"
        [ariaLabel]="'paginator.jump' | mTranslate"
        [ngModel]="page() + 1"
        (ngModelChange)="changePage($event - 1)"
      />
    }
    @if (showJumpToPageInput()) {
      <m-input-number
        [min]="1"
        [max]="pageCount() || 1"
        [disabled]="!pageCount()"
        [ariaLabel]="'paginator.jump' | mTranslate"
        [ngModel]="page() + 1"
        (ngModelChange)="$event && changePage($event - 1)"
      />
    }
    @if (rowsPerPageOptions(); as options) {
      <m-select
        [options]="options"
        [ariaLabel]="'paginator.rowsPerPage' | mTranslate"
        [ngModel]="rows()"
        (ngModelChange)="changeRows($event)"
      />
    }

    <div class="end"><ng-content select="[paginatorEnd]" /></div>
  `,
  styleUrls: ['../../shared/base.scss', './paginator.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'navigation',
    '[attr.aria-label]': 'ariaLabel() || null',
    '[hidden]': '!alwaysShow() && pageCount() <= 1',
  },
})
export class PaginatorComponent {
  // Index of the first row shown: 0, then 10, 20... with 10 rows per page
  readonly first = model(0);
  // Rows per page
  readonly rows = model(10);
  // Number of rows of the whole list
  readonly totalRecords = input(0, { transform: numberAttribute });
  // Page numbers shown at once
  readonly pageLinkSize = input(5, { transform: numberAttribute });
  // e.g. [10, 20, 50]: dropdown of the rows per page
  readonly rowsPerPageOptions = input<number[] | null>(null);
  readonly showPageLinks = input(true, { transform: booleanAttribute });
  // Buttons to the first and last pages
  readonly showFirstLastIcon = input(true, { transform: booleanAttribute });
  readonly showCurrentPageReport = input(false, { transform: booleanAttribute });
  // With {currentPage}, {totalPages}, {first}, {last}, {rows} and {totalRecords}.
  // "1 of 12" by default
  readonly currentPageReportTemplate = input('');
  readonly showJumpToPageDropdown = input(false, { transform: booleanAttribute });
  readonly showJumpToPageInput = input(false, { transform: booleanAttribute });
  // false: hidden with a single page
  readonly alwaysShow = input(true, { transform: booleanAttribute });
  readonly ariaLabel = input('Pagination');

  readonly pageChange = output<PageChange>();

  readonly pageCount = computed(() => Math.ceil(this.totalRecords() / this.rows()) || 0);
  // From 0
  readonly page = computed(() => Math.floor(this.first() / this.rows()) || 0);
  protected readonly pages = computed(() =>
    Array.from({ length: this.pageCount() }, (_, i) => i + 1),
  );
  // Around the current page
  protected readonly pageLinks = computed(() => {
    const count = this.pageCount();
    const size = Math.min(this.pageLinkSize(), count);
    const start = Math.max(0, Math.min(Math.ceil(this.page() - size / 2), count - size));
    return Array.from({ length: size }, (_, i) => start + i);
  });

  constructor() {
    // The page is gone, e.g. its last row was deleted: back to the last one
    effect(() => {
      const last = this.pageCount() - 1;
      if (last >= 0 && this.page() > last) untracked(() => this.changePage(last));
    });
  }

  changePage(page: number) {
    const pageCount = this.pageCount();
    if (page < 0 || page >= pageCount) return;
    const rows = this.rows();
    const first = page * rows;
    if (first === this.first()) return;
    this.first.set(first);
    this.pageChange.emit({ page, first, rows, pageCount });
  }

  // Stays on the page that has the same first row
  protected changeRows(rows: number) {
    if (rows === this.rows()) return;
    this.rows.set(rows);
    const page = this.page();
    this.first.set(page * rows);
    this.pageChange.emit({ page, first: page * rows, rows, pageCount: this.pageCount() });
  }

  protected report(template: string): string {
    const total = this.totalRecords();
    const values: Record<string, number> = {
      currentPage: this.pageCount() ? this.page() + 1 : 0,
      totalPages: this.pageCount(),
      first: total ? this.first() + 1 : 0,
      last: Math.min(this.first() + this.rows(), total),
      rows: this.rows(),
      totalRecords: total,
    };
    return template.replace(/\{(\w+)\}/g, (text, key) => String(values[key] ?? text));
  }
}
