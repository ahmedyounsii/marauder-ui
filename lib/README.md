# Marauder UI

**[Live demo and documentation](https://ahmedyounsii.github.io/marauder-ui/)**

Angular UI components: buttons, fields, dialogs, overlays, table, country and currency pickers. Light and dark mode, 5 primary colors and 13 surface colors.

## Install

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

**Types:** `text`, `email`, `tel`, `url`, `search`, `textarea`, `password`, `number`, `mask`, `phone`, `autocomplete`, `select`, `radio`, `selectbutton`, `country`, `currency`, `date`, `time`, `file`, `checkbox`, `switch`, `slider`, `knob`, `rating`.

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
- InputMask: Backspace and Delete skip the separators.
- Datepicker, Table, Knob, RatingStars, Slider: arrows, Home / End, Enter.
- Menu: arrows, Home / End, letters, Enter or Space. Right opens a submenu, left or Escape closes it.
- Popover: Escape and Tab out of it close it.

## Customize

Each component has CSS variables for its paddings, font sizes and colors:

```css
m-panel {
  --m-panel-header-padding: 20px;
}
```

The classes of the next sections are in `utilities.css`.

## Spacing

| Step | Token | Value |
| ---- | ----- | ----- |
| `0` | | 0 |
| `1` | `--m-spacing-xs` | 4px |
| `2` | `--m-spacing-sm` | 8px |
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
| `text-primary` | `--m-primary-color` |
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

They only set the color, so the element needs a border. `border-0` is the `--m-surface-0` color, it does not remove the border.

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
