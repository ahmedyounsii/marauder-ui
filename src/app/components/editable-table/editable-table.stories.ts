import { ChangeDetectionStrategy, Component, input, model, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { ButtonComponent } from '../button/button.component';
import type { TablePaginator } from '../table/table.component';
import {
  EditableTableComponent,
  type EditableTableColumn,
  type TableRowSave,
} from './editable-table.component';

// A component of the app, that the table doesn't know
@Component({
  selector: 'story-color-picker',
  template: `
    @for (color of colors(); track color) {
      <button
        type="button"
        [style.background]="color"
        [attr.aria-label]="ariaLabel() + ' ' + color"
        [attr.aria-pressed]="value() === color"
        [disabled]="disabled()"
        (click)="value.set(color)"
      ></button>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 6px;
    }
    button {
      width: 24px;
      height: 24px;
      padding: 0;
      border: 2px solid var(--m-surface-0);
      cursor: pointer;
    }
    button[aria-pressed='true'] {
      outline: 2px solid var(--m-primary-500);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class ColorPickerComponent {
  readonly value = model<string | null>(null);
  readonly colors = input<string[]>([]);
  readonly ariaLabel = input('');
  readonly disabled = input(false);
}

const PRODUCTS = [
  {
    id: 1,
    name: 'Vintage T-shirt',
    status: 'draft',
    price: 39,
    color: '#10b981',
    date: '2026-12-26',
    online: false,
    maker: { country: 'tn', city: 'Tunis' },
  },
  {
    id: 2,
    name: 'Hoodie',
    status: 'published',
    price: 89.5,
    color: '#6366f1',
    date: '2026-12-24',
    online: true,
    maker: { country: 'fr', city: 'Lyon' },
  },
  {
    id: 3,
    name: 'Tote bag',
    status: 'archived',
    price: null,
    color: '#f59e0b',
    date: '2026-12-19',
    online: false,
    maker: { country: 'tn', city: 'Sfax' },
  },
];

const NAME: EditableTableColumn = {
  field: 'name',
  title: 'Product',
  icon: 'mi mi-bag-1',
  sortable: true,
  editor: { type: 'text', required: true, minLength: 2, maxLength: 40 },
};
const STATUS: EditableTableColumn = {
  field: 'status',
  title: 'Status',
  type: 'tag',
  tags: {
    draft: { label: 'Draft', variant: 'warning' },
    published: { label: 'Published', variant: 'success' },
    archived: { label: 'Archived', variant: 'neutral' },
  },
  editor: true,
};
const PRICE: EditableTableColumn = {
  field: 'price',
  title: 'Price',
  type: 'currency',
  currency: 'TND',
  sortable: true,
  editor: { type: 'number', min: 0, required: true },
};
const COLUMNS: EditableTableColumn[] = [
  { field: 'id', title: 'Id' },
  NAME,
  STATUS,
  PRICE,
  { field: 'date', title: 'Date', type: 'date', editor: true },
  { field: 'online', title: 'Online', type: 'boolean', align: 'center', editor: { type: 'switch' } },
];

const CITIES: Record<string, string[]> = {
  tn: ['Tunis', 'Sfax', 'Sousse'],
  fr: ['Paris', 'Lyon', 'Lille'],
};

type EditableTableArgs = {
  config: EditableTableColumn[];
  data: unknown[];
  editMode: 'cell' | 'row';
  ariaLabel: string;
  striped: boolean;
  loading: boolean;
  paginator: TablePaginator | boolean;
  selectionMode: 'single' | 'multiple' | null;
  reorderableRows: boolean;
  reorderableColumns: boolean;
  resizableColumns: boolean;
  rowSave: (event: TableRowSave) => void;
  rowCancel: (row: unknown) => void;
};

const meta: Meta<EditableTableArgs> = {
  title: 'Display/EditableTable',
  component: EditableTableComponent,
  decorators: [moduleMetadata({ imports: [ButtonComponent, EditableTableComponent] })],
  parameters: {
    docs: {
      description: {
        component:
          'The same as `m-table`, with an `editor` in the columns to edit: any field of `m-dynamic-form` with its options and rules, `true` for the one that goes with the type of the column, or a component of the app with `{ type: "component", component: MyPicker }`. `[(data)]` gets the new rows, and `(rowSave)` what changed.',
      },
    },
  },
  argTypes: {
    editMode: { control: 'inline-radio', options: ['cell', 'row'] },
    selectionMode: { control: 'inline-radio', options: [null, 'single', 'multiple'] },
  },
  args: {
    config: COLUMNS,
    data: PRODUCTS,
    editMode: 'cell',
    ariaLabel: 'Products',
    striped: false,
    loading: false,
    paginator: false,
    selectionMode: null,
    reorderableRows: false,
    reorderableColumns: false,
    resizableColumns: false,
    rowSave: fn(),
    rowCancel: fn(),
  },
  render: (args) => ({
    props: args,
    template: `
      <m-editable-table [config]="config" [data]="data" [editMode]="editMode" [ariaLabel]="ariaLabel"
        [striped]="striped" [loading]="loading" [paginator]="paginator" [selectionMode]="selectionMode"
        [reorderableRows]="reorderableRows" [reorderableColumns]="reorderableColumns"
        [resizableColumns]="resizableColumns" (rowSave)="rowSave($event)" (rowCancel)="rowCancel($event)" />`,
  }),
};
export default meta;
type Story = StoryObj<EditableTableArgs>;

/** A click on a cell, or Enter, edits it. Enter or leaving it saves, Escape cancels. */
export const Default: Story = {};

/** `editMode="row"`: the buttons edit all the cells of a row, then save or cancel. */
export const RowMode: Story = { args: { editMode: 'row' } };

/** `type: 'component'`: any component with a `value` model, or a `ControlValueAccessor`. */
export const CustomComponent: Story = {
  args: {
    config: [
      NAME,
      {
        field: 'color',
        title: 'Color',
        editor: {
          type: 'component',
          component: ColorPickerComponent,
          inputs: { colors: ['#10b981', '#6366f1', '#f59e0b', '#ef4444'] },
        },
      },
      PRICE,
    ],
  },
};

/**
 * The rules read the row being edited: the cities follow the country, and the price of an archived
 * product can't be edited.
 */
export const DependentFields: Story = {
  args: {
    editMode: 'row',
    config: [
      NAME,
      STATUS,
      {
        field: 'maker.country',
        title: 'Country',
        editor: {
          type: 'select',
          options: [
            { label: 'Tunisia', value: 'tn' },
            { label: 'France', value: 'fr' },
          ],
        },
      },
      {
        field: 'maker.city',
        title: 'City',
        editor: {
          type: 'select',
          required: true,
          options: (_value, row) =>
            CITIES[(row['maker'] as { country: string }).country] ?? [],
        },
      },
      {
        ...PRICE,
        editor: {
          type: 'number',
          min: 0,
          required: { data: 'status', equals: 'published' },
          disabled: { data: 'status', equals: 'archived' },
        },
      } as EditableTableColumn,
    ],
  },
};

const SIZES = ['S', 'M', 'L'];

/** Every type of field, one per row. */
export const AllFields: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const fields: [EditableTableColumn['editor'], unknown][] = [
      [{ type: 'text' }, 'Hoodie'],
      [{ type: 'email' }, 'hello@example.com'],
      [{ type: 'url' }, 'https://example.com'],
      [{ type: 'textarea', rows: 2 }, 'Soft cotton'],
      [{ type: 'password' }, 'secret'],
      [{ type: 'number', min: 0, max: 100, showArrows: true }, 12],
      [{ type: 'mask', mask: '99-99' }, '12-34'],
      [{ type: 'phone', country: 'tn' }, '+21620123456'],
      [{ type: 'autocomplete', options: ['Red', 'Green', 'Blue'] }, 'Red'],
      [{ type: 'select', options: SIZES }, 'M'],
      [{ type: 'select', options: SIZES, multiple: true }, ['S', 'M']],
      [{ type: 'radio', options: SIZES }, 'M'],
      [{ type: 'selectbutton', options: SIZES }, 'M'],
      [{ type: 'country' }, 'tn'],
      [{ type: 'currency' }, 'TND'],
      [{ type: 'date' }, '2026-12-31'],
      [{ type: 'time' }, '14:30'],
      [{ type: 'color' }, '#1e90ff'],
      [{ type: 'file' }, null],
      [{ type: 'checkbox' }, true],
      [{ type: 'switch' }, false],
      [{ type: 'slider' }, 30],
      [{ type: 'knob' }, 60],
      [{ type: 'rating' }, 4],
    ];
    return {
      props: {
        tables: fields.map(([editor, value]) => {
          const type = (editor as { type: string }).type;
          return {
            type,
            config: [
              { field: 'id', title: 'Type', width: '160px' },
              { field: 'value', title: 'Value', editor },
            ],
            data: [{ id: type, value }],
          };
        }),
      },
      template: `
        <div style="display:grid;gap:12px;max-width:560px">
          @for (table of tables; track $index) {
            <m-editable-table [config]="table.config" [data]="table.data" [ariaLabel]="table.type" />
          }
        </div>`,
    };
  },
};

/** `table.edit(row)` opens a row just added, and `(rowCancel)` tells when to take it out. */
export const AddRow: Story = {
  parameters: { controls: { disable: true } },
  render: () => {
    const data = signal<{ id: number; name?: string }[]>(PRODUCTS);
    let nextId = 4;
    return {
      props: {
        config: COLUMNS,
        data,
        add: (table: EditableTableComponent) => {
          const row = { id: nextId++ };
          data.update((rows) => [...rows, row]);
          table.edit(row);
        },
        cancel: (row: { id: number; name?: string }) => {
          if (!row.name) data.update((rows) => rows.filter(({ id }) => id !== row.id));
        },
      },
      template: `
        <m-editable-table #table editMode="row" ariaLabel="Products" [config]="config" [data]="data()"
          (dataChange)="data.set($event)" (rowCancel)="cancel($event)" />
        <m-button style="margin-top:12px" size="sm" severity="secondary" variant="outlined" (click)="add(table)">Add a product</m-button>`,
    };
  },
};
