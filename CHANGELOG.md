# Changelog

What changes for the apps that use `marauder-ui`. The versions follow [Semantic Versioning](https://semver.org): until the first stable one, a minor version (0.2, 0.3) can break something, and says so under **Breaking**.

## Unreleased

### Breaking

- `ThemeService.primary()` is a `ThemePrimary`: a `PrimaryColor`, or the brand color of the app. Only the types of an app that stores it as a `PrimaryColor` change.
- Colors: the filled elements of the statuses, the links and the selected texts are darker in light mode, to be readable (see **Changed**). `--m-primary-color` stays `--m-primary-500`, with every palette and in both modes.

### Added

- Brand color: `provideUi({ theme: { primary: '#7c3aed' } })` and `ThemeService.setPrimary('#7c3aed')` make every shade from one color, or take your own shades. `theme` also sets the default `surface` and `mode`.
- The documentation lists the CSS variables of every component, with a search.
- Spacing tokens between two steps: `--m-spacing-xs-plus` (6px) and `--m-spacing-sm-plus` (12px).
- Border width classes: `border-[1px]` adds a solid border, from `border-[0px]` to `border-[8px]`. The `border-*` color classes set its color: `border-[1px] border-50`.
- Message: the `primary` and `secondary` severities.
- HeaderNav: `<ng-template #left let-mobile>`, next to the logo, e.g. for a breadcrumb. Without `items`, it takes the free space.
- Editable table: an asterisk in the header of the required columns.
- Table: `requiredFields` puts that asterisk on the columns given, and `--m-table-required-color` sets its color.
- New components:
  - Forms: `m-tree-select`, `m-cascade-select` and `m-input-chips`.
  - Data: `m-tree-table`, `m-image`, `m-image-viewer` and `m-gallery`.
  - Navigation and actions: `m-command-palette` and `m-speed-dial`.
  - Charts: `m-bar-chart`, `m-line-chart` and `m-pie-chart`, drawn in SVG without another library. Each one takes a single `config`, and `--m-chart-color-1` to `8` are their colors.
  - Display: `m-screen-display`, widgets in rows of 12 columns. Its "Modify" button opens a dialog to move them by drag and drop, and to change their width and the rows. `[(layout)]` is what to save, and `[breakpoints]` sets the widths of each row.
- Table and editable table:
  - `exportCsv()` and `exportExcel()` download the rows, without another library.
  - `groupBy` puts the rows together, with `[(collapsedGroups)]` and `mTableGroup` for their title.
  - `total` in a column adds it up at the bottom, and `groupTotals` under each group.
  - `columnChooser` and `[(hiddenColumns)]` show and hide the columns.
  - `stateKey` keeps the sort, the filters, the rows per page and the columns after a reload.
- Select: `optionGroup` groups the options, and `virtualScroll` is for the long lists.
- Tree: `filter` searches in the nodes, and `reorderable` moves them by drag and drop or with Alt and the arrows.
- Datepicker: `showTime` adds the time to the date, and `multiple` picks several dates.
- File upload: `url` or `uploader` sends the files, with their progress, a cancel and a retry.
- Dynamic form: `hideRequiredError` leaves the message of an empty required field to the screen readers.

### Changed

- Primary color: the same tokens with every palette, in light and dark mode: 500, 600 on hover, 700 when pressed, a white text on them, and 600 for the texts in the primary color. They don't all reach 4.5:1. The text on a brand color is white too.
- Contrast: the other texts of the components reach 4.5:1 (WCAG AA), in light and dark mode.
  - Light mode: the filled elements of the statuses take a darker shade under a white text. The `warn` ones stay bright, with a dark text, and get lighter on hover.
  - Dark mode: the filled buttons and badges of the statuses have a dark text instead of a white one.
  - Placeholders, hints and other muted texts take `--m-surface-600` instead of `--m-surface-500`.
  - New tokens: `--m-primary-text-color` for a text in the primary color, and `--m-success-*`, `--m-info-*`, `--m-warn-*` and `--m-danger-*` for the statuses. `text-primary` uses the first one.
- Dialog: a long text without a control scrolls with the keyboard.
- Editable table: an empty required field turns red, without the message under it.
- Sidebar: collapsed, the mouse over its header no longer opens it.
- Tree: the icon and the chevron of a selected row take `--m-tree-selected-color`, like its label. A row is as wide as its content, and its indent is a margin: the background starts at the node.

### Fixed

- Dialog, drawers, command palette and image viewer: with `reset.css`, opening one on a scrolled page no longer hides the header and moves the sidebar to the top. The page behind no longer scrolls, and doesn't move when its scrollbar goes away.

## 0.2.0 - 2026-12-31

### Breaking

- Select: `--m-select-list-padding` is removed. Use `paddingContent`, `paddingContentX` and `paddingContentY` for the padding of a `m-popover`.
- Carousel: the arrows are now outside the slides. `navigatorsOnSlide` puts them back over the slides.

### Added

- `ng add marauder-ui` installs the package and sets up the app: styles, images and `provideUi()`.
- New components:
  - Forms: `m-color-picker` and `m-input-otp`, also as the `color` and `otp` fields of `m-dynamic-form`.
  - Data: `m-editable-table`, `m-pick-list`, `m-organization`, `m-timeline` and `m-meter-group`.
  - Navigation and layout: `m-sidebar`, `m-header-nav` and `m-divider`.
- Dynamic form: a field of type `component` shows a component of the app.
- Carousel: `navPos` places the arrows, `numScroll` and `responsiveConfig` set how many slides pass and show for each screen width, and the slides can be dragged with the mouse.
- Popover: `paddingContent`, `paddingContentX` and `paddingContentY`.
- `--m-input-border-color` and `--m-input-hover-border-color` set the borders of all the fields at once, and `--m-global-border-color` the one of the other borders.

### Changed

- Select: tighter options, a lighter placeholder, and the same radius as the other fields.
- Tag: the padding and the font size of the sizes.

### Fixed

- Apps no longer include the phone data and the lists of countries and currencies when they don't use them: about 5 kB less, gzipped.
- The global radius variables have a unit (`0px`), so that they work in `calc()`.
- `isMobile()` returns false on the server instead of failing.

## 0.1.1 - 2026-12-31

### Changed

- The examples of the documentation are in English, with a link to the live demo.

## 0.1.0 - 2026-12-31

First version on npm.
