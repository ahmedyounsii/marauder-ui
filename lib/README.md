# Marauder UI

**[Live demo and documentation](https://ahmedyounsii.github.io/marauder-ui/)**

Angular UI components: buttons, fields, dialogs, overlays, table, country and currency pickers. Light and dark mode, 5 primary colors and 13 surface colors.

## Install

```bash
ng add marauder-ui
```

It installs the package, then adds the styles, the images and `provideUi()` to the app. It asks for the language, the look of the whole page (`reset.css` and `montserrat.css`), the utility classes and the images.

The components work with server-side rendering and hydration.

### By hand

```bash
npm install marauder-ui
```

In `angular.json`, add the styles, and the flags and currency icons if you use them:

```json
"assets": [
  { "glob": "**/*", "input": "public" },
  { "glob": "**/*", "input": "node_modules/marauder-ui/assets", "output": "/" }
],
"styles": [
  "node_modules/marauder-ui/styles.css",
  "src/styles.scss"
]
```

`styles.css` is the only one needed: the colors and the icon font. It doesn't change the rest of the page. The others are optional, to add next to it:

| File | What it does |
| ---- | ------------ |
| `reset.css` | Base look of the whole page: no margins, headings, thin scrollbars, background and text color of the theme, Montserrat as the font. Put it before `styles.css` |
| `montserrat.css` | Loads the Montserrat font |
| `utilities.css` | The classes for spacing, flex and grid, texts, colors and radius described below |

Without `reset.css`, the components take the font of the page, and the page chooses its own background: `var(--m-surface-0)` follows the theme and the dark mode.

In `app.config.ts`, pick the language of the texts built in the components (`'en'`, the default, or `'fr'`):

```ts
import { provideUi } from 'marauder-ui';

export const appConfig: ApplicationConfig = {
  providers: [provideUi({ lang: 'en' })],
};
```

No translation library is needed. Change the language with `inject(LanguageService).use('fr')`: the texts, the country and currency names and the dates follow.

## Use

```ts
import { ButtonComponent, InputComponent } from 'marauder-ui';

@Component({
  imports: [ButtonComponent, InputComponent],
  template: `
    <m-input placeholder="Name" />
    <m-button severity="info" icon="mi mi-tick">Save</m-button>
  `,
})
```

`ConfirmService`, `ToastService` and `LoaderService` need their component once in the app root: `<m-confirm-dialog />`, `<m-toast />`, `<m-loader-mask />`.

## Forms from a list of fields

`<m-dynamic-form>` draws a form from its `fields`: a `type` per form component, a `label`, the rules, and conditions.

```ts
fields: DynamicFormField[] = [
  { name: 'kind', type: 'radio', label: 'You are', options: ['Person', 'Company'], required: true },
  // Shown, and required, for a company only
  { name: 'vat', type: 'text', label: 'VAT number', required: true, visible: { field: 'kind', equals: 'Company' } },
  // Depends on what the app knows
  { name: 'discount', type: 'number', suffix: ' %', max: 50, visible: { data: 'user.role', in: ['admin', 'sales'] } },
];
```

```html
<m-dynamic-form [fields]="fields" [data]="{ user }" [(value)]="customer" (formSubmit)="save($event)" />
```

**Layout:** labels sit above the fields, in `[columns]` columns (`span` in a field takes several). `layout="horizontal"` puts one field per row with the label on the left, `--m-dynamic-form-label-width` wide.

**Types:** `text`, `email`, `tel`, `url`, `search`, `textarea`, `password`, `number`, `mask`, `otp`, `phone`, `autocomplete`, `select`, `radio`, `selectbutton`, `country`, `currency`, `date`, `time`, `color`, `file`, `checkbox`, `switch`, `slider`, `knob`, `rating`.

**Conditions:** `visible`, `required` and `disabled` take `true` / `false`, a rule, or a function `(value, data) => boolean`.

| Rule | True when |
| ---- | --------- |
| `{ field: 'kind', equals: 'Company' }` | The field has this value |
| `{ data: 'user.role', equals: 'admin' }` | `[data]` has this value at this path |
| `{ field: 'terms' }` | The value is truthy |
| `{ all: [...] }`, `{ any: [...] }`, `{ not: ... }` | All, one, or none of the rules are |

Tests: `equals`, `notEquals`, `in`, `notIn`, `gt`, `gte`, `lt`, `lte`, `contains`, `matches`, `empty`. Several in one rule must all pass.

A hidden field is not validated, is not in the value, and counts as empty in the other conditions. `options` can also be a function `(value, data) => [...]`, for a list that depends on another field.

## Table: sort, filter, many rows

```ts
columns: TableColumn[] = [
  { field: 'product', title: 'Product', sortable: true, filterable: true },
  { field: 'total', title: 'Total', type: 'currency', currency: 'EUR', sortable: true, filterable: true },
];
```

```html
<m-table [config]="columns" [data]="orders" [(sort)]="sort" [(filters)]="filters" [search]="search" paginator />
```

**Sort:** a click on a title sorts up, then down, then no more. Shift + click sorts several columns. Rows without a value stay last. `compare` in a column gives its own order.

**Filter:** the fields follow the `type` of the column, and so does its value in `filters`.

| Type | Value |
| ---- | ----- |
| `text` | `'shirt'`, a part of the text, whatever the capitals and accents |
| `number`, `currency` | `{ min: 10, max: 50 }` |
| `date` | `{ from: '2026-12-01', to: '2026-12-31' }` |
| `boolean` | `true` or `false` |
| `tag` | `['pending', 'delivered']` |

`search` keeps the rows that have all its words, in any column.

**From a server:** with `[totalRecords]`, the table doesn't sort or filter by itself. `(query)` gives `{ first, rows, sort, filters }` each time one of them changes. It is not sent for the first page, which the app loads itself, nor for `search`.

**Many rows:** `scrollHeight="400px"` keeps the header in view. Add `virtualScroll` to only draw the visible rows: they all take `[rowHeight]` pixels (48 by default) on one line, without details nor handles to move them.

**Totals:** `total` in a column is `'sum'`, `'average'`, `'min'`, `'max'`, `'count'` or a function of the rows. It adds up all the rows found, not only the page. From a server, give them: `[totals]="{ total: 5400 }"`.

**Groups:** `groupBy="status"` puts the rows with the same value together, under a title that closes them. `groupTotals` adds the totals of each group, `[(collapsedGroups)]` holds the closed ones, and `<ng-template mTableGroup let-label="label" let-count="count">` replaces the title. Not with `virtualScroll`, and the rows can't be moved by hand.

**Columns:** `columnChooser` adds a button to show and hide them, and `[(hiddenColumns)]` holds the hidden fields. `hideable: false` keeps a column in place.

**Saved state:** `stateKey="orders"` keeps the sort, the filters, the rows per page, the closed groups, and the order, the widths and the choice of the columns in the `localStorage` (`stateStorage="session"` for the tab only). `table.resetState()` goes back to the start.

**Export:**

```html
<m-button (click)="table.exportExcel({ filename: 'orders' })">Excel</m-button>
<m-button (click)="table.exportCsv({ rows: 'selected', separator: ';' })">CSV</m-button>
<m-table #table [config]="columns" [data]="orders" />
```

`rows` is `'all'` (default: all the rows found), `'page'` or `'selected'`. From a server, the table only has the rows of its page. In a column, `exportable: false` leaves it out and `exportValue` gives another value.

## Tree table

`<m-tree-table>` takes the columns of `<m-table>`, and rows that open on other rows:

```ts
nodes: TreeTableNode[] = [
  { key: 'web', data: { name: 'Website', budget: 42000 }, children: [
    { key: 'design', data: { name: 'Design', budget: 12000 } },
  ] },
];
```

```html
<m-tree-table [config]="columns" [nodes]="nodes" [(expandedKeys)]="open" selectionMode="checkbox" [(selection)]="keys" />
```

A sort orders the rows inside each parent, and `search` keeps the parents of what it finds.

## Editable table

`<m-editable-table>` is `<m-table>` with cells to edit: the columns with an `editor`. It has the same inputs and outputs, but for `virtualScroll`.

```ts
columns: EditableTableColumn[] = [
  { field: 'id', title: 'Id' },
  { field: 'name', title: 'Name', editor: { type: 'text', required: true, maxLength: 40 } },
  // true: the field of the type of the column, here a number
  { field: 'price', title: 'Price', type: 'currency', currency: 'EUR', editor: true },
  { field: 'city', title: 'City', editor: { type: 'select', options: (_, row) => citiesOf(row['country']) } },
  // A component of the app
  { field: 'color', title: 'Color', editor: { type: 'component', component: ColorPicker, inputs: { alpha: true } } },
];
```

```html
<m-editable-table [config]="columns" [(data)]="products" (rowSave)="save($event)" />
```

**Editor:** any field of the dynamic form, with its options and its rules. The conditions and the functions read the row as it is being edited: `disabled: { data: 'status', equals: 'sold' }`. A disabled cell can't be edited.

**Required:** the columns with a `required` editor have an asterisk in their header; with a condition, only while a row being edited meets it. An empty required field turns red without a message under it. The other errors show theirs.

**Your component** needs a `value` model (`value = model()`), or a `ControlValueAccessor`. It also gets `inputId`, `ariaLabel`, `placeholder`, `disabled`, `required` and `invalid`, if it has these inputs. The dynamic form takes it too, with the same `type: 'component'`.

**`editMode`:** with `cell` (default), a click or Enter edits a cell. Enter or leaving it saves, Escape cancels, and it stays open while it is not valid. With `row`, buttons at the end of the rows edit all their cells, then save or cancel.

**Save:** `data` gets a new array, and `(rowSave)` gives `{ row, previous, changes, index }`. `changes` only has the new values, by field. Each row needs its own `rowKey` (`id` by default).

**Add a row:** put it in `data`, then call `table.edit(row)`. `(rowCancel)` gives the row when its edition is given up.

## Long and grouped selects

```html
<m-select [options]="products" optionLabel="name" optionValue="id" optionGroup="category" filter />
<m-select [options]="orders" optionLabel="name" optionValue="id" virtualScroll filter />
```

**Groups:** `optionGroup` is the field with the group of each option, or a function.

**Many options:** `virtualScroll` only draws the visible ones. They all take `[optionHeight]` pixels (34 by default), on one line.

**In a tree:** `<m-tree-select [nodes]="nodes">` picks in the nodes of `<m-tree>`. The value is a key, or an array of keys with `selectionMode="multiple"` or `"checkbox"`.

**Step by step:** `<m-cascade-select [options]="options">` opens a list beside the other. Each option is `{ value, label, children }`; `selectParents` also lets pick the ones with `children`. An option with `leaf: false` and no `children` asks for them with `(loadChildren)`.

## Chips

```html
<m-input-chips [(ngModel)]="tags" placeholder="Add a tag" [max]="5" />
```

Enter, a comma or a semicolon adds the text, and a pasted list is split. `[separators]` changes these characters, and `[accept]`, a function, refuses a text. `(rejected)` tells why one was refused.

## Dates: time, several days

```html
<m-datepicker showTime defaultTime="09:00" dataType="string" [(ngModel)]="meeting" />
<m-datepicker multiple dataType="string" [(ngModel)]="daysOff" />
```

With `showTime`, a string value is `'2026-12-31T14:30'`, in 24 hours. `[timeStep]` is the step of the minutes (5 by default). It doesn't go with `range` nor `multiple`. With `multiple`, the value is an array, picked in the calendar only.

## Upload files

```html
<m-file-upload multiple url="/api/files" [headers]="headers" autoUpload (uploaded)="add($event.response)" />
```

**Send:** with `url`, each file goes in its own request, in the `file` field (`fieldName`) of a form. Without `autoUpload`, a button sends them, or `upload()`. `[maxParallel]` is how many go at once (3 by default).

**With HttpClient**, to keep your interceptors:

```ts
uploader: FileUploader = (file) => {
  const body = new FormData();
  body.append('file', file);
  return this.http.post('/api/files', body, { reportProgress: true, observe: 'events' });
};
```

```html
<m-file-upload multiple [uploader]="uploader" (uploadFailed)="log($event.error)" />
```

An `uploader` can also return a Promise: it gets `{ signal, progress }`, to stop on a cancel and to give a percentage.

## Tree: search and move

```html
<m-tree filter reorderable [(nodes)]="nodes" [canDrop]="canDrop" (nodeMove)="save($event)" />
```

**Search:** `filter` adds a field that keeps the nodes found and their parents. `[(filterText)]` holds its text.

**Move:** by drag and drop, or with Alt and the arrows. `nodes` gets a new array, then `(nodeMove)` gives `{ node, from, to, index, nodes }`, where `from` and `to` are the parents (`null` at the top). `canDrop(node, parent)` says where a node can go.

## Images

```html
<m-image src="room.jpg" alt="The room" width="300px" preview downloadable />
<m-gallery [images]="[{ src: 'one.jpg', alt: 'The room', caption: 'Room' }]" />
```

`preview` opens the image on the whole screen, to zoom, turn and move it. `<m-gallery>` shows one image with the others as thumbnails (`thumbnails` is their side), or all of them with `layout="grid"`. `<m-image-viewer [(open)]="open" [images]="images">` is the whole screen alone.

## Command palette

Once in the app root. Ctrl + K, or Cmd + K on a Mac, opens it:

```ts
commands: CommandPaletteItem[] = [
  { label: 'Orders', group: 'Pages', icon: 'mi mi-cart-1', command: () => this.router.navigate(['/orders']) },
  { label: 'New order', group: 'Actions', keywords: 'add create', command: () => this.create() },
];
```

```html
<m-command-palette [items]="commands" hotkey="mod+k" />
```

`shortcut` in a command is only shown: the app listens to it. To search on a server, set `[filter]="false"` and change `items` on `(queryChange)`.

## Speed dial

```html
<m-speed-dial style="position: fixed; inset: auto 24px 24px auto" [items]="[{ label: 'New order', icon: 'mi mi-cart-1', command: create }]" />
```

`direction` is where the actions open: `up` (default), `down`, `left` or `right`.

## Organization

```ts
nodes: OrganizationNode[] = [
  {
    key: 'amy',
    name: 'Amy Elsner',
    title: 'Founder & CEO',
    image: 'amy.jpg', // the initials without one
    children: [
      // An icon instead of the avatar, colored by a severity or any CSS color
      { key: 'sales', name: 'Sales', icon: 'mi mi-cart-1', severity: 'success' },
      { key: 'design', name: 'Design', icon: 'mi mi-paint-roller', color: '#d946ef' },
      // Children to load
      { key: 'code', name: 'Engineering', leaf: false },
    ],
  },
];
```

```html
<m-organization [nodes]="nodes" [(collapsedKeys)]="closed" (loadChildren)="load($event)" />
```

**Expand and collapse:** everything is shown, but the children of the `collapsedKeys`. `(expand)` and `(collapse)` give the node.

**Lazy:** the button of a node with `leaf: false` and no `children` calls `(loadChildren)`, then spins until a new `nodes` array has them. `children: []` means nobody: the button goes away. If the request fails, take the key out of `[(loadingKeys)]` to allow another try.

**Selection:** with `selectable`, a click on a card selects it with everybody under it, and another one unselects them. `[(selection)]` holds the keys.

**Cards:** `<ng-template #node let-node>` replaces their content.

## Timeline

```ts
items: TimelineItem[] = [
  { title: 'Ordered', description: 'Paid by card', date: '15 Oct, 10:30' },
  // An icon instead of the dot, colored by a severity or any CSS color
  { title: 'Shipped', date: '16 Oct, 09:15', icon: 'mi mi-delivery', color: '#8b5cf6' },
  { title: 'Delivered', date: '18 Oct, 11:45', icon: 'mi mi-tick', severity: 'success' },
];
```

```html
<m-timeline [items]="items" align="alternate" ariaLabel="History of the order" />
```

**Layout:** `align` is the side of the contents: `start` (default, after the line), `end` or `alternate`. The dates are on the other side. With `orientation="horizontal"`, the items scroll when each one has less than `--m-timeline-item-min-width`.

**Templates:** `<ng-template #item let-item let-index="index">` replaces the title and the description, `#opposite` the date, and `#marker` the dot. `--m-timeline-marker-size` is the size of the icons and of your markers.

## Charts

Bars, lines and pies, drawn in SVG without another library. Each chart takes everything in one `config`:

```ts
sales: BarChartConfig = {
  title: 'Sales by month',
  labels: ['Jan', 'Feb', 'Mar'],
  series: [
    { name: 'Shop', data: [1200, 1900, 1500] },
    { name: 'Website', data: [800, 1400, 2100], color: '#8b5cf6' },
  ],
  format: { style: 'currency', currency: 'EUR' },
  stacked: true,
  radius: 6,
};

visits: LineChartConfig = { labels: this.days, series: this.visitsByDay, smooth: true, area: true };

orders: PieChartConfig = {
  data: [
    { label: 'Delivered', value: 62 },
    { label: 'On the way', value: 25 },
    { label: 'Returned', value: 13 },
  ],
  donut: true,
  showTotal: true,
  radius: 8,
};
```

```html
<m-bar-chart [config]="sales" />
<m-line-chart [config]="visits" />
<m-pie-chart [config]="orders" />
```

**All of them:** `title`, `ariaLabel` (when there is no title), `height`, `format` (options of `Intl.NumberFormat`, or a function), `legend`, `table` (shows the values under the chart) and `emptyText`.

**Bars and lines:** `labels`, `series`, `min` and `max`. A `null` value leaves a hole. The axis starts at 0: only a line chart can start higher, with `min`.

**Bars:** `stacked`, `horizontal`, `showValues`, `barSize` and `radius` (end of the bars, in px; `--m-chart-bar-radius` sets it for every chart).

**Lines:** `smooth`, `area` and `points`.

**Pies:** `data`, `donut`, `showTotal` and `radius` (corners of the slices, in px).

**New data:** give a new object, as with any input: `config.set({ ...config(), series })` with a signal. Changing the arrays inside it does not update the chart.

**Colors:** `--m-chart-color-1` to `--m-chart-color-8`, on `:root`, or the `color` of a series. Past eight, the series are grey: group the smallest ones under "Other".

## Screen display

Widgets in rows of 12 columns, that the user can arrange. "Modify" opens a dialog with a small copy of each widget:

```html
<m-screen-display [(layout)]="layout">
  <h2 displayHeader>Dashboard</h2>
  <m-screen-display-row key="charts" [breakpoints]="{ md: 1100, sm: 700 }">
    <m-screen-display-widget key="sales" label="Sales" cols="col-4 col-md-6 col-sm-12">
      <m-bar-chart [config]="sales" />
    </m-screen-display-widget>
    <m-screen-display-widget key="visits" label="Visits" cols="col-4 col-md-6 col-sm-12">
      <m-line-chart [config]="visits" />
    </m-screen-display-widget>
    <m-screen-display-widget key="orders" label="Orders" cols="col-4 col-md-12">
      <m-pie-chart [config]="orders" />
    </m-screen-display-widget>
  </m-screen-display-row>
  <m-screen-display-row key="bottom">
    <m-screen-display-widget key="table" label="Last orders" cols="col-12">
      <m-table [config]="columns" [data]="rows" />
    </m-screen-display-widget>
  </m-screen-display-row>
</m-screen-display>
```

Import `ScreenDisplayComponent`, `ScreenDisplayRowComponent` and `ScreenDisplayWidgetComponent`.

**In the dialog:** drag a widget to another place, to another row, or between two rows for a new one. Drag its edge, or use - and +, to change its columns. The rows can be added and moved, and the empty ones are not kept. Large, medium and small have their own columns, in the same order. Nothing changes on the page before "Save".

**Columns:** `cols` is a text, without brackets: `col-3` out of 12, `col-md-6` when the display is narrower than 992px, and `col-sm-12` when it is narrower than 640px. It is the width of the display, not of the screen. A size that is missing takes the columns of the larger one.

**Breakpoints:** `[breakpoints]="{ md: 1100, sm: 700 }"` changes these widths for one row: small under 700px, medium under 1100px, large from there. You can give only one. In the dialog, the header of each row shows its size and the widths where it applies. A row that the user adds has the ones of the row its first widget comes from. When the rows are not at the same size, the dialog opens on "This screen", with each row as on the page. With server rendering, the page first has the default widths, until Angular starts.

**Keep the changes:** `layout` only has texts, so it can be saved as JSON:

```ts
layout = signal<ScreenDisplayLayout>(JSON.parse(localStorage.getItem('dashboard') ?? '[]'));

constructor() {
  effect(() => localStorage.setItem('dashboard', JSON.stringify(this.layout())));
}
```

Give each widget and each row a `key` that doesn't change: the saved layout finds them, and the breakpoints, with it. A widget added to the template later comes in a new row at the end. An empty layout is the one of the template, also after "Reset".

**Your own button:** `[editable]="false"` hides "Modify", and `edit()` opens the dialog.

The widgets keep their state when they move. The dialog shows a still picture of them, without their videos and their iframes.

## Pick list

Two lists, to pick items from one into the other, by drag and drop or with the buttons:

```html
<m-pick-list
  [(source)]="people"
  [(target)]="team"
  sourceTitle="Available Members"
  targetTitle="Team Members"
  targetEmpty="Drag members here"
  (moved)="save($event)"
>
  <ng-template #item let-person>{{ person.name }}, {{ person.job }}</ng-template>
</m-pick-list>
```

**Items:** each one needs its own `itemKey` (`id` by default), unique in both lists. Without a template, they show their `itemLabel` (`name` by default). Texts and numbers work too.

**Drag:** a copy of the item, of the same width and height, follows the pointer, and a placeholder ("Drop here", or your `dropLabel`) shows where it drops, in the other list or at another place of its own. The other selected items of the list come with it. With a finger, hold the item first. Escape cancels.

**Moves:** `source` and `target` get new arrays, then `(moved)` gives `{ items, from, to, index }`. `[(selection)]` holds the keys of the selected items.

**Layout:** one list above the other, or side by side with `layout="horizontal"`. `--m-pick-list-height` is the height of each one.

## Menu

```ts
items: MenuItem[] = [
  { label: 'Edit', icon: 'mi mi-edit-1', command: () => this.edit() },
  { label: 'Export', items: [{ label: 'PDF' }, { label: 'CSV' }] },
  { separator: true },
  { label: 'Delete', icon: 'mi mi-trash-1', danger: true, command: () => this.remove() },
];
```

```html
<m-button [mMenuTrigger]="menu">Actions</m-button>
<m-menu #menu [items]="items" ariaLabel="Actions" />
```

Import `MenuComponent` and `MenuTriggerDirective`. For a right click, put `[mContextMenu]="menu"` (`ContextMenuDirective`) on an element. For the rows of a table, use one menu and open it with `menu.toggle($event)`.

## Translations

The labels you give the components (select options, table columns, tags...) can be plain texts or translation keys.

**Another language, or other texts:** pass them to `provideUi`. Missing keys fall back to English.

```ts
provideUi({
  lang: 'ar',
  translations: {
    ar: { common: { close: 'إغلاق', search: 'بحث...' } },
    en: { common: { noResults: 'Nothing found' } },
  },
})
```

**App that uses its own translation library:** give `provideUi` a `translator`. It runs in an injection context and returns a function that gives the text of a key, or `null` to use the built-in text. Read a signal in it so the components update when the language changes. With ngx-translate:

```ts
import { inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { map } from 'rxjs';

provideUi({
  lang: 'fr',
  translator: () => {
    const ngx = inject(TranslateService);
    const lang = toSignal(ngx.onLangChange.pipe(map((event) => event.lang)));
    return (key, params) => {
      lang();
      const text = ngx.instant(key, params);
      return text === key ? null : text;
    };
  },
})
```

The built-in texts are in `UI_TRANSLATIONS.fr` / `UI_TRANSLATIONS.en`, to copy into your own files.

## Keyboard

Every component works without a mouse:

- Dialog, Drawer, BottomDrawer: the focus moves in, Tab stays inside, Escape closes, the focus goes back to the button that opened it.
- Select: arrows, Home / End, Enter or Space, Escape. Typing letters jumps to an option; Backspace removes the last chip.
- SelectButton, Accordion, NavTabs, theme colors: Tab reaches the group, the arrows move inside it (left and right follow right-to-left pages).
- InputNumber: arrows step the value, Page Up / Page Down by ten steps. `showArrows` adds up and down buttons.
- TimePicker: arrows step the time, Alt + down opens the panel; there, Tab goes from the hours to the minutes.
- ColorPicker: Alt + down opens the panel; on the square, left / right change the saturation, up / down the brightness, by 10 with Shift.
- InputMask: Backspace and Delete skip the separators.
- InputOtp: Backspace clears the cell, then the one before; left / right, Home / End move between the cells.
- Datepicker, Table, Knob, RatingStars, Slider: arrows, Home / End, Enter.
- PickList: arrows, Home / End; Space selects, Shift + arrows and Ctrl + A select several. Enter moves to the other list, Alt + up / down moves inside the list.
- ScreenDisplay: in the dialog, on the first button of a widget, left / right move it in its row, up / down to another row, or to a new one at the ends.
- Menu: arrows, Home / End, letters, Enter or Space. Right opens a submenu, left or Escape closes it.
- Popover: Escape and Tab out of it close it.
- Tree, TreeTable: up / down, right opens, left closes or goes to the parent, Home / End, Enter or Space. In a `reorderable` tree, Alt + arrows move the node.
- CascadeSelect: up / down, right opens the next list, left goes back, Enter picks.
- InputChips: Backspace removes the last chip, left goes to the chips, Delete removes the focused one.
- CommandPalette: up / down, Enter runs, Escape closes.
- SpeedDial: the arrows move, Escape closes.
- BarChart, LineChart, PieChart: the arrows and Home / End go through the values, Escape hides them.
- Image on the whole screen: + and - zoom, R turns, the arrows change the image, Escape closes.

## Customize

### Brand color

```ts
provideUi({ theme: { primary: '#7c3aed' } })
```

**Color:** any CSS hex color (its opacity is ignored). It is the shade 500, exactly; the ten others are made from it, and reversed in dark mode. The texts on it are white: for a light color, set a dark `--m-primary-contrast-color` (see **CSS variables**). `primary` also takes a palette (`'emerald'`, `'blue'`, `'violet'`, `'orange'`, `'yellow'`, `'rose'`), or your own shades in hex: `{ 50: '#f5f3ff', 100: ..., 950: '#2e1065' }`. A wrong value gives the default color, with a warning in development.

**Surface and mode:** `theme` also has `surface` (`'slate'`, `'zinc'`...) and `mode` (`'light'`, `'dark'`, `'system'`).

**At runtime:** `inject(ThemeService).setPrimary('#0ea5e9')`, or `<m-theme-panel />` for the user, which shows your color first. The choice is kept in the browser, and comes before `provideUi`: with `setPrimary(theme.defaultPrimary)`, the user follows `provideUi` again.

**Server-side rendering:** the shades are in the HTML of the server. Only the choices kept in the browser wait for the app to start.

### CSS variables

Each component has CSS variables for its paddings, font sizes and colors. [All of them, with a search](https://ahmedyounsii.github.io/marauder-ui/?path=/story/theme-component-tokens--all-tokens).

```css
/* Every panel. Use the tag of the component: set on a parent or :root, it has no effect */
m-panel {
  --m-panel-header-padding: 20px;
}

/* One size, in one place */
.toolbar m-button.sm {
  --m-btn-radius: 8px;
}

/* Shared by all the components */
:root {
  --m-input-radius: 8px;
  --m-card-radius: 12px;
}

/* On the brand color. :root alone is weaker than the theme */
:root[data-primary='custom'] {
  --m-primary-contrast-color: #fffbeb;
}
```

**Colors of the elements:** use these tokens for your own elements, rather than a shade:

| Token | For |
| ----- | --- |
| `--m-primary-color`, `--m-primary-hover-color`, `--m-primary-active-color` | The background of a filled element. `--m-primary-color` is always `--m-primary-500` |
| `--m-primary-contrast-color` | The text on it: always white |
| `--m-primary-text-color` | A text in the primary color, on the page |

`success`, `info`, `warn` and `danger` have the same five: `--m-danger-color`, `--m-danger-text-color`... Their texts keep a contrast of 4.5:1, in light and dark mode. The primary color doesn't: for a dark text on it, set `--m-primary-contrast-color` in `:root`, or in `:root[data-primary='custom']` with a brand color.

The classes of the next sections are in `utilities.css`.

## Spacing

| Step | Token | Value |
| ---- | ----- | ----- |
| `0` | | 0 |
| `1` | `--m-spacing-xs` | 4px |
| | `--m-spacing-xs-plus` | 6px |
| `2` | `--m-spacing-sm` | 8px |
| | `--m-spacing-sm-plus` | 12px |
| `3` | `--m-spacing-md` | 16px |
| `4` | `--m-spacing-lg` | 24px |
| `5` | `--m-spacing-xl` | 32px |
| `6` | `--m-spacing-xxl` | 48px |

Classes: `m` (margin) or `p` (padding), then the side, then the step: `mb-2`, `px-3`, `p-4`. Sides: `t` top, `b` bottom, `s` start, `e` end, `x` start and end, `y` top and bottom, none for all. Start and end follow right-to-left pages. Margins also have `auto` (`ms-auto`), and flex or grid containers have `gap-0` to `gap-6`.

```html
<div class="p-3 mb-2">...</div>
```

Override the tokens in `:root` to change every class at once.

## Flex and grid

| Class | Effect |
| ----- | ------ |
| `flex`, `inline-flex`, `grid`, `inline-grid` | Display |
| `flex-row`, `flex-col`, `flex-row-reverse`, `flex-col-reverse` | Direction |
| `flex-wrap`, `flex-nowrap`, `flex-wrap-reverse` | Wrapping |
| `justify-start` / `center` / `end` / `between` / `around` / `evenly` / `stretch` | Main axis |
| `items-start` / `center` / `end` / `stretch` / `baseline` | Cross axis |
| `content-start` / `center` / `end` / `between` / `around` / `evenly` / `stretch` | Wrapped lines |
| `self-auto` / `start` / `center` / `end` / `stretch` / `baseline` | Cross axis, one item |
| `flex-1`, `flex-auto`, `flex-none`, `grow-0`, `grow-1`, `shrink-0`, `shrink-1` | Size of a flex item |
| `grid-cols-1` ... `grid-cols-12`, `grid-rows-1` ... `grid-rows-6` | Equal columns, rows |
| `col-span-1` ... `col-span-12`, `row-span-1` ... `row-span-6`, `col-span-full`, `row-span-full` | Columns, rows taken by an item |

```html
<div class="flex items-center justify-between gap-2">...</div>

<div class="grid grid-cols-3 gap-3">
  <div class="col-span-2">...</div>
  <div>...</div>
</div>
```

## Font sizes

| Class | Token | Value |
| ----- | ----- | ----- |
| `text-xs` | `--m-font-size-xs` | 0.75rem (12px) |
| `text-sm` | `--m-font-size-sm` | 0.875rem (14px) |
| `text-md` | `--m-font-size-md` | 1rem (16px) |
| `text-lg` | `--m-font-size-lg` | 1.25rem (20px) |
| `text-xl` | `--m-font-size-xl` | 1.5rem (24px) |
| `text-xxl` | `--m-font-size-xxl` | 2rem (32px) |

They combine with the text colors: `class="text-sm text-500"`. Override the tokens in `:root` to change the scale.

## Font weights

| Class | Token | Value |
| ----- | ----- | ----- |
| `font-normal` | `--m-font-weight-normal` | 400 |
| `font-medium` | `--m-font-weight-medium` | 500 |
| `font-semibold` | `--m-font-weight-semibold` | 600 |
| `font-bold` | `--m-font-weight-bold` | 700 |
| `font-extrabold` | `--m-font-weight-extrabold` | 800 |
| `font-black` | `--m-font-weight-black` | 900 |

These are the weights of the Montserrat font that comes with the library.

## Text colors

| Class | Color |
| ----- | ----- |
| `text-0`, `text-50`, `text-100` ... `text-950` | `--m-surface-*` |
| `text-primary` | `--m-primary-text-color` |
| `text-primary-50`, `text-primary-100` ... `text-primary-950` | `--m-primary-*` |

They follow the selected colors. The shades are reversed in dark mode, so `text-700` stays readable in both modes.

## Background colors

| Class | Color |
| ----- | ----- |
| `bg-0`, `bg-50`, `bg-100` ... `bg-950` | `--m-surface-*` |
| `bg-primary` | `--m-primary-color` |
| `bg-primary-50`, `bg-primary-100` ... `bg-primary-950` | `--m-primary-*` |

They follow the selected colors and the dark mode, like the text colors:

```html
<div class="bg-100 text-700 p-3">...</div>
```

## Border colors

| Class | Color |
| ----- | ----- |
| `border-0`, `border-50`, `border-100` ... `border-950` | `--m-surface-*` |
| `border-primary` | `--m-primary-color` |
| `border-primary-50`, `border-primary-100` ... `border-primary-950` | `--m-primary-*` |

They only set the color. `border-[1px]` adds the border, a solid one on the 4 sides, from `border-[0px]` to `border-[8px]`:

```html
<div class="border-[1px] border-50">...</div>
```

Without a color class, its color is `--m-global-border-color`. `border-0` is the `--m-surface-0` color: `border-[0px]` removes the border.

## Border radius

| Class | Token | Value |
| ----- | ----- | ----- |
| `radius-0` | | 0 |
| `radius-xs` | `--m-radius-xs` | 2px |
| `radius-sm` | `--m-radius-sm` | 4px |
| `radius-md` | `--m-radius-md` | 8px |
| `radius-lg` | `--m-radius-lg` | 12px |
| `radius-xl` | `--m-radius-xl` | 16px |
| `radius-xxl` | `--m-radius-xxl` | 24px |
| `radius-full` | `--m-radius-full` | 999px (pill) |
| `radius-circle` | | 50% |
| `radius-card` | `--m-card-radius` | 0, same as the cards |
| `radius-button` | `--m-button-radius` | 0, same as the buttons |
| `radius-input` | `--m-input-radius` | 0, same as the fields |

For one side only, add `t` top, `b` bottom, `s` start or `e` end: `radius-t-md`, `radius-b-card` (all but `radius-circle`). Start and end follow right-to-left pages.

For one corner only, add `tl` top left, `tr` top right, `bl` bottom left or `br` bottom right: `radius-tl-md`, `radius-br-card` (all but `radius-circle`).

The components have square corners by default. To round them, and the classes with them:

```css
:root {
  --m-card-radius: var(--m-radius-lg);
  --m-button-radius: var(--m-radius-md);
  --m-input-radius: var(--m-radius-md);
}
```

## Hover colors

Put `hover:` before any text, background or border color class to apply it on hover only:

```html
<div class="bg-50 text-700 hover:bg-100 hover:text-primary">...</div>
```

They have no effect on touch screens, where the hover would stay after a tap.

## License

MIT for the code. The icons, fonts and flags keep their own licenses, below.

## Credits

Icons: [Solar Icon Set](https://www.figma.com/community/file/1166831539721848736) by 480 Design, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Converted to a font, with some icons renamed.

[Montserrat](https://github.com/JulietaUla/Montserrat) (OFL), [flag-icons](https://github.com/lipis/flag-icons) (MIT). Some currency symbols come from [Noto Sans](https://github.com/notofonts) (OFL). The phone formats come from [libphonenumber](https://github.com/google/libphonenumber) (Apache 2.0).
