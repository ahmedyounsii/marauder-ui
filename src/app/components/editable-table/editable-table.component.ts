import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  type Signal,
  type TemplateRef,
  untracked,
  viewChild,
  viewChildren,
  type WritableSignal,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ButtonComponent } from '../button/button.component';
import { DynamicFormComponent } from '../dynamic-form/dynamic-form.component';
import {
  checkFormCondition,
  type DynamicFormValue,
  isEmptyFormValue,
} from '../dynamic-form/form-conditions';
import type { DynamicFormField, FormOptions } from '../dynamic-form/form-fields';
import type { PageChange } from '../paginator/paginator.component';
import {
  readField as read,
  type TableFilters,
  type TableQuery,
  type TableSort,
} from '../table/table-query';
import {
  TableCellDirective,
  type TableCells,
  type TableColumn,
  type TableColumnReorder,
  type TableColumnResize,
  TableComponent,
  type TableCsvOptions,
  type TableExcelOptions,
  TableExpandDirective,
  TableGroupDirective,
  type TablePaginator,
  type TableRowClick,
  type TableRowReorder,
} from '../table/table.component';

type EditorOf<T> = T extends unknown
  ? Omit<T, 'name' | 'label' | 'span' | 'visible' | 'defaultValue'>
  : never;

// Field that edits a cell: any type of m-dynamic-form with its options and rules, or a component of
// the app: { type: 'component', component: ColorPicker, inputs: { ... } }.
// The conditions read the row, as it is being edited, with data: { data: 'status', equals: 'sold' }.
// It is also the last argument of the functions. A disabled cell can't be edited
export type TableEditor = EditorOf<DynamicFormField>;

// editor: true for the field that goes with the type of the column (a number, a date, a checkbox,
// a select with the tags...)
export type EditableTableColumn = TableColumn & { editor?: TableEditor | true };

// row: with the new values, in a new object. previous: the row before.
// changes: only the new values, by field. index: place of the row in [data]
export type TableRowSave = { row: any; previous: any; changes: DynamicFormValue; index: number };

// What is being edited
type Draft = {
  id: unknown;
  // The only field, with [editMode] 'cell'
  field: string | null;
  original: unknown;
  // The row with what is typed
  current: WritableSignal<unknown>;
  // Values given to the forms when they open
  values: Record<string, DynamicFormValue>;
  // Fields of the form of each cell, by column
  editors: Signal<Map<string, DynamicFormField[]>>;
};

// Column of the buttons, with [editMode] 'row'
const ACTIONS = '$actions';

// Copy of the row with another value, and of the objects on the way
const write = (target: any, path: string, value: unknown): unknown => {
  const [key, ...rest] = path.split('.');
  const copy = Array.isArray(target)
    ? [...target]
    : Object.assign(Object.create(Object.getPrototypeOf(target ?? {})), target);
  copy[key] = rest.length ? write(target?.[key], rest.join('.'), value) : value;
  return copy;
};

// Name of a field in the form of its cell: Angular wants no dots
const nameOf = (field: string) => field.replaceAll('.', '-');

const isSame = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) ||
  (isEmptyFormValue(a) && isEmptyFormValue(b)) ||
  (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]));

const optionValues = (options: FormOptions, value: DynamicFormValue, row: any): unknown[] =>
  (typeof options === 'function' ? options(value, row) : options).map((option) =>
    typeof option === 'object' ? option.value : option,
  );

// m-table whose cells can be edited: the columns with an [editor] in their [config].
// <m-editable-table [config]="columns" [(data)]="products" (rowSave)="save($event)" />
// All the rest is the same as m-table, but for virtualScroll: the fields have no fixed height
@Component({
  selector: 'm-editable-table',
  imports: [
    NgTemplateOutlet,
    UiTranslatePipe,
    ButtonComponent,
    DynamicFormComponent,
    TableComponent,
    TableExpandDirective,
  ],
  templateUrl: './editable-table.component.html',
  styleUrls: ['../../shared/base.scss', './editable-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.resizable]': 'resizableColumns()' },
})
export class EditableTableComponent {
  readonly config = input.required<EditableTableColumn[]>();
  // The rows, replaced by a new array at each save
  readonly data = model<any>([]);
  // 'cell': a click on a cell (or Enter) edits it. Enter or leaving the cell saves, Escape cancels.
  // 'row': buttons at the end of the rows edit all their cells, then save or cancel
  readonly editMode = input<'cell' | 'row'>('cell');
  // A cell or a row was valid, and changed
  readonly rowSave = output<TableRowSave>();
  // Edited, then given up, e.g. to remove a row just added
  readonly rowCancel = output<any>();

  // The same as in m-table
  readonly cells = input<TableCells>({});
  // Needed here: what is being edited is known by it
  readonly rowKey = input('id');
  readonly ariaLabel = input('');
  readonly striped = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly loadingRows = input<number | null>(null);
  readonly emptyTitle = input('common.noResults');
  readonly emptyIcon = input('mi mi-search-1');
  readonly paginator = input<TablePaginator | boolean | '' | null | undefined>(null);
  readonly first = model(0);
  readonly rows = model(10);
  readonly totalRecords = input<number | null>(null);
  readonly pageChange = output<PageChange>();
  readonly sort = model<TableSort[]>([]);
  readonly filters = model<TableFilters>({});
  readonly search = input('');
  readonly query = output<TableQuery>();
  readonly scrollHeight = input('');
  readonly selectionMode = input<'single' | 'multiple' | null>(null);
  readonly selection = model<any>(null);
  readonly clickable = input(false, { transform: booleanAttribute });
  readonly rowClick = output<TableRowClick>();
  readonly expandMode = input<'single' | 'multiple'>('multiple');
  readonly expanded = model<readonly unknown[]>([]);
  readonly reorderableRows = input(false, { transform: booleanAttribute });
  readonly rowReorder = output<TableRowReorder>();
  readonly reorderableColumns = input(false, { transform: booleanAttribute });
  readonly columnReorder = output<TableColumnReorder>();
  readonly resizableColumns = input(false, { transform: booleanAttribute });
  readonly columnResize = output<TableColumnResize>();
  readonly locale = input('');
  readonly groupBy = input('');
  readonly collapsedGroups = model<readonly unknown[]>([]);
  readonly groupTotals = input(false, { transform: booleanAttribute });
  readonly totals = input<Record<string, unknown> | null>(null);
  readonly hiddenColumns = model<readonly string[]>([]);
  readonly columnChooser = input(false, { transform: booleanAttribute });
  readonly stateKey = input('');
  readonly stateStorage = input<'local' | 'session'>('local');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly customCells = contentChildren(TableCellDirective);
  protected readonly expand = contentChild(TableExpandDirective);
  protected readonly groupTemplate = contentChild(TableGroupDirective);
  private readonly table = viewChild.required(TableComponent);
  private readonly forms = viewChildren(DynamicFormComponent);
  private readonly cellTemplate = viewChild.required<TemplateRef<unknown>>('cell');
  private readonly actionsTemplate = viewChild.required<TemplateRef<unknown>>('actions');

  // By [rowKey]. A single one with [editMode] 'cell'
  private readonly drafts = signal<ReadonlyMap<unknown, Draft>>(new Map());

  // Width of the buttons once a column is resized. Not a signal: it goes with the next [config]
  private actionsWidth?: string;
  protected readonly columns = computed((): TableColumn[] => {
    const columns = this.config();
    if (this.editMode() !== 'row') return columns;
    return [
      ...columns,
      {
        field: ACTIONS,
        title: 'table.actions',
        frozen: 'right',
        width: this.actionsWidth,
        hideable: false,
        exportable: false,
      },
    ];
  });

  // Asterisk in the header. With a condition, while a row being edited meets it
  protected readonly requiredFields = computed((): string[] =>
    this.config()
      .filter(({ editor, field }) => {
        if (!editor || editor === true || !editor.required || editor.disabled === true) return false;
        const { required } = editor;
        if (required === true) return true;
        return [...this.drafts().values()].some((draft) => {
          if (draft.field !== null && draft.field !== field) return false;
          const row = draft.current() as DynamicFormValue;
          return checkFormCondition(required, { [nameOf(field)]: read(row, field) }, row);
        });
      })
      .map(({ field }) => field),
  );

  // Custom cells of the app
  protected readonly displays = computed(
    (): TableCells => ({
      ...this.cells(),
      ...Object.fromEntries(
        this.customCells().map((cell) => [cell.mTableCell(), cell.template] as const),
      ),
    }),
  );
  protected readonly templates = computed(
    (): TableCells => ({
      ...this.displays(),
      ...Object.fromEntries(
        this.config()
          .filter(({ editor }) => editor)
          .map(({ field }) => [field, this.cellTemplate()]),
      ),
      [ACTIONS]: this.actionsTemplate(),
    }),
  );

  constructor() {
    // A press outside of the edited cell. It saves once the click is over: the cell gets another
    // size, and what is under the pointer would move before being clicked
    effect((onCleanup) => {
      const draft = [...this.drafts().values()].find(({ field }) => field !== null);
      if (!draft) return;
      const page = this.host.nativeElement.ownerDocument;
      const listeners = new AbortController();
      const options = { signal: listeners.signal, capture: true };
      page.addEventListener(
        'pointerdown',
        ({ target }) => {
          this.pressedOutside = !this.editorOf(draft)?.contains(target as Node);
        },
        options,
      );
      page.addEventListener(
        'pointerup',
        () => {
          if (!this.pressedOutside) return;
          setTimeout(() => {
            this.pressedOutside = false;
            if (!listeners.signal.aborted) this.save(draft);
          });
        },
        options,
      );
      // The finger scrolls
      page.addEventListener('pointercancel', () => (this.pressedOutside = false), options);
      onCleanup(() => {
        listeners.abort();
        this.pressedOutside = false;
      });
    });
  }

  private pressedOutside = false;

  // The same as m-table
  exportCsv(options?: TableCsvOptions) {
    this.table().exportCsv(options);
  }

  exportExcel(options?: TableExcelOptions) {
    this.table().exportExcel(options);
  }

  openColumns(event: Event) {
    this.table().openColumns(event);
  }

  resetState() {
    this.table().resetState();
  }

  // Edits a row, e.g. one just added to [data], or one of its cells with [editMode] 'cell' (the
  // first one by default)
  edit(row: unknown, field?: string) {
    const editable = this.config().filter((column) => this.canEdit(column, row));
    const first = editable.find((column) => column.field === field) ?? editable[0];
    if (!first) return;
    const byCell = this.editMode() === 'cell';
    const id = this.idOf(row);
    const open = this.drafts().get(id);
    if (open && (!byCell || open.field === first.field)) {
      this.formOf(open, first.field)?.focus(nameOf(first.field));
      return;
    }
    if (byCell) {
      // One cell at a time: the other one stays if it is not valid
      for (const other of this.drafts().values()) if (!this.save(other, true)) return;
      row = this.find(id)?.row ?? row;
    }
    const draft = this.createDraft(id, row, byCell ? first.field : null);
    this.drafts.update((drafts) => new Map([...drafts, [id, draft]]));
    this.afterRender(() => {
      const form = this.formOf(draft, first.field);
      form?.focus(nameOf(first.field));
      // A component without anything to focus: Escape and Enter still work
      const editor = this.editorOf(draft, first.field);
      if (editor && !editor.contains(editor.ownerDocument.activeElement)) editor.focus();
    });
  }

  protected idOf(row: unknown): unknown {
    return read(row, this.rowKey()) ?? row;
  }

  protected keyOf(row: unknown): unknown {
    return read(row, this.rowKey()) ?? '';
  }

  protected draftOf(row: unknown): Draft | undefined {
    return this.drafts().get(this.idOf(row));
  }

  protected canEdit(column: EditableTableColumn, row: any): boolean {
    const { editor, field } = column;
    if (!editor) return false;
    if (editor === true || editor.disabled === undefined) return true;
    return !checkFormCondition(editor.disabled, { [nameOf(field)]: read(row, field) }, row);
  }

  protected canEditRow(row: unknown): boolean {
    return this.config().some((column) => this.canEdit(column, row));
  }

  // Always the same object for a draft: another one would start the form again
  protected valueOf(draft: Draft, field: string): DynamicFormValue {
    // null: without a value, the form would give its default one, as if it was typed
    return (draft.values[field] ??= { [nameOf(field)]: read(draft.original, field) ?? null });
  }

  protected update(draft: Draft, field: string, form: DynamicFormValue) {
    const before = draft.current();
    const name = nameOf(field);
    if (!(name in form) || Object.is(read(before, field) ?? null, form[name] ?? null)) return;
    draft.current.set(write(before, field, form[name]));
    this.dropMissingOptions(draft, field, before);
  }

  protected onKeydown(event: KeyboardEvent, draft: Draft) {
    if (event.defaultPrevented || event.isComposing) return;
    const target = event.target as HTMLElement;
    const editor = event.currentTarget as HTMLElement;
    if (event.key === 'Escape') {
      // A list or a calendar closes first
      if (editor.querySelector('[popover].open')) return;
      // Not the dialog around the table
      event.preventDefault();
      event.stopPropagation();
      this.cancel(draft, target);
    } else if (event.key === 'Enter') {
      // Enter has its own use there. With Ctrl, it saves from anywhere
      const busy = target.closest('button, a, textarea, [contenteditable], [popover]');
      if (busy && !event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      this.save(draft, true, target);
    }
  }

  // Tab out of the edited cell
  protected onFocusOut(event: FocusEvent, draft: Draft | undefined) {
    // No draft: the focused field is being removed
    if (!draft || draft.field === null || this.pressedOutside) return;
    const next = event.relatedTarget as Node | null;
    // null: nothing took the focus, or the window lost it
    if (next && !(event.currentTarget as HTMLElement).contains(next)) this.save(draft);
  }

  protected cancel(draft: Draft, from?: HTMLElement) {
    this.close(draft, from);
    this.rowCancel.emit(draft.original);
  }

  // False when a field is not valid: it stays open with its error, focused if asked.
  // from: where the focus was, to give it back to the cell or to the row
  protected save(draft: Draft, focus = false, from?: HTMLElement): boolean {
    if (this.drafts().get(draft.id) !== draft) return true;
    // Some fields only read what is typed once left ("1/2/26")
    const active = this.host.nativeElement.ownerDocument.activeElement as HTMLElement | null;
    const isTyping = !!active?.closest('.editor') && this.host.nativeElement.contains(active);
    if (isTyping) active!.blur();

    const forms = [...draft.editors().keys()]
      .map((field) => ({ field, form: this.formOf(draft, field) }))
      .filter(({ form }) => !!form);
    // All of them, to show all the errors
    const invalid = forms.filter(({ form }) => !form!.checkFields(false));
    if (invalid.length) {
      if (focus) invalid[0].form!.focus(nameOf(invalid[0].field));
      else if (isTyping) active!.focus();
      return false;
    }

    const typed = draft.current();
    const changes: DynamicFormValue = {};
    for (const field of draft.editors().keys()) {
      const value = read(typed, field);
      if (!isSame(value, read(draft.original, field))) changes[field] = value;
    }
    this.close(draft, from);
    const found = this.find(draft.id);
    if (!found || !Object.keys(changes).length) return true;

    // On the row as it is now: the app may have changed it meanwhile
    const { row: previous, index } = found;
    const row = Object.entries(changes).reduce<any>(
      (result, [field, value]) => write(result, field, value),
      previous,
    );
    this.data.set(this.data().map((other: unknown, i: number) => (i === index ? row : other)));
    this.refreshSelection(draft.id, row);
    this.rowSave.emit({ row, previous, changes, index });
    return true;
  }

  protected reorderRows(event: TableRowReorder) {
    this.data.set(event.data);
    this.rowReorder.emit(event);
  }

  protected reorderColumns(event: TableColumnReorder) {
    this.columnReorder.emit({ ...event, columns: this.withoutActions(event.columns) });
  }

  protected resizeColumns(event: TableColumnResize) {
    this.actionsWidth = event.columns.find(({ field }) => field === ACTIONS)?.width;
    // Not a column of the app
    if (event.field === ACTIONS) return;
    this.columnResize.emit({ ...event, columns: this.withoutActions(event.columns) });
  }

  private withoutActions(columns: TableColumn[]): TableColumn[] {
    return columns.filter(({ field }) => field !== ACTIONS);
  }

  private find(id: unknown): { row: unknown; index: number } | null {
    const rows: unknown[] = this.data() ?? [];
    const index = rows.findIndex((row) => this.idOf(row) === id);
    return index < 0 ? null : { row: rows[index], index };
  }

  // The selection holds the rows themselves
  private refreshSelection(id: unknown, row: unknown) {
    const selection = this.selection();
    const isRow = (other: unknown) => !!other && this.idOf(other) === id;
    if (Array.isArray(selection)) {
      if (selection.some(isRow)) this.selection.set(selection.map((r) => (isRow(r) ? row : r)));
    } else if (isRow(selection)) this.selection.set(row);
  }

  private createDraft(id: unknown, row: unknown, only: string | null): Draft {
    return {
      id,
      field: only,
      original: row,
      current: signal(row),
      values: {},
      editors: computed(() => {
        const columns = this.config().filter(
          ({ editor, field }) => editor && (only === null || field === only),
        );
        // Not followed: the forms would start again when another row is saved
        return untracked(
          () => new Map(columns.map((column) => [column.field, [this.fieldOf(column, row)]])),
        );
      }),
    };
  }

  private fieldOf(column: EditableTableColumn, row: unknown): DynamicFormField {
    const value = read(row, column.field);
    const editor = column.editor === true ? this.defaultEditor(column, value) : column.editor!;
    const field = {
      ...editor,
      name: nameOf(column.field),
      label: column.title || column.field,
    } as DynamicFormField;
    // Dates stay dates
    if (field.type === 'date' && !field.dataType) {
      const isDate = (Array.isArray(value) ? value[0] : value) instanceof Date;
      return { ...field, dataType: isDate ? 'date' : 'string' };
    }
    return field;
  }

  private defaultEditor(column: TableColumn, value: unknown): TableEditor {
    switch (column.type) {
      case 'number':
        return { type: 'number', maxFractionDigits: column.format?.maximumFractionDigits };
      case 'currency': {
        const { currency } = column;
        const format = new Intl.NumberFormat('en', { style: 'currency', currency });
        return { type: 'number', maxFractionDigits: format.resolvedOptions().maximumFractionDigits };
      }
      case 'date':
        return { type: 'date' };
      case 'boolean':
        return { type: 'checkbox' };
      case 'tag': {
        const rows: unknown[] = this.data() ?? [];
        const used = new Set(
          rows.flatMap((row) => read(row, column.field)).filter((item) => !isEmptyFormValue(item)),
        );
        // The keys of the tags are texts, the values of the rows may be numbers
        const values = column.tags
          ? Object.keys(column.tags).map(
              (key) => [...used].find((item) => String(item) === key) ?? key,
            )
          : [...used];
        return {
          type: 'select',
          multiple: Array.isArray(value),
          options: values.map((item) => ({
            value: item,
            label: column.tags?.[String(item)]?.label || String(item),
          })),
        };
      }
      default:
        return { type: 'text' };
    }
  }

  // Lists that depend on the edited field: a value no longer offered goes away
  private dropMissingOptions(draft: Draft, edited: string, before: unknown) {
    for (const [path, [field]] of draft.editors()) {
      if (path === edited || !('options' in field) || typeof field.options !== 'function') continue;
      const row = draft.current();
      const value = read(row, path);
      const { name } = field;
      // A free text can be anything
      if (isEmptyFormValue(value) || field.type === 'autocomplete') continue;
      const offered = optionValues(field.options, { [name]: value }, before);
      const now = optionValues(field.options, { [name]: value }, row);
      const isGone = (item: unknown) => offered.includes(item) && !now.includes(item);
      const kept = Array.isArray(value)
        ? value.filter((item) => !isGone(item))
        : isGone(value)
          ? null
          : value;
      if (isSame(kept, value)) continue;
      this.formOf(draft, path)?.value.set({ [name]: kept });
      // Not drawn when it is disabled
      this.update(draft, path, { [name]: kept });
    }
  }

  private formOf(draft: Draft, field: string): DynamicFormComponent | undefined {
    const fields = draft.editors().get(field);
    return this.forms().find((form) => form.fields() === fields);
  }

  private editorOf(draft: Draft, field = draft.field): HTMLElement | null {
    const form = field === null ? undefined : this.formOf(draft, field);
    return form?.element.closest<HTMLElement>('.editor') ?? null;
  }

  private close(draft: Draft, from?: HTMLElement) {
    // The cell and the row stay in the page, not what is in them
    const place = from?.closest<HTMLElement>(draft.field === null ? 'tr' : 'td');
    this.drafts.update((drafts) => new Map([...drafts].filter(([, other]) => other !== draft)));
    if (!place) return;
    this.afterRender(() =>
      place.querySelector<HTMLElement>(draft.field === null ? '.edit-row button' : '.display')?.focus(),
    );
  }

  private afterRender(action: () => void) {
    afterNextRender(action, { injector: this.injector });
  }
}
