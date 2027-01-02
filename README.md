<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo/marauder-ui-dark.svg">
  <img src="public/logo/marauder-ui.svg" alt="marauder ui" height="64">
</picture>

# Marauder UI

**[Live demo and documentation](https://ahmedyounsii.github.io/marauder-ui/)** · [npm](https://www.npmjs.com/package/marauder-ui)

Angular 22 UI components, with their Storybook 11 catalogue.

## Run

Needs Node.js 22.22.3+, 24.15+ or 26+ (check with `node -v`).

```bash
npm install
npm run storybook        # catalogue, http://localhost:6006
npm start                # small demo page, http://localhost:4200
npm run build-storybook  # static site in storybook-static/
```

## Test

```bash
npx playwright install chromium  # once
npm test                         # components in a real browser (*.spec.ts)
npm run build-storybook
npm run test:a11y                # every story with axe, in light and dark mode
```

`npm run test:a11y` fails on new problems only. The known ones are in `scripts/a11y-known.json`: take a line out once it is fixed. GitHub Actions runs all of it on each push.

The checks of the package need `npm run build:lib` first:

```bash
npm run test:ssr     # every component rendered on the server, then hydrated in a browser
npm run test:ng-add  # ng add marauder-ui, on new apps kept in memory
npm run size         # what the components add to an app
```

- **test:ssr** renders a new component without inputs. If it needs some, or a parent, add a case in `scripts/ssr/cases.mjs`.
- **tokens**: `npm run tokens` writes `src/app/themes/tokens.json`, the CSS variables shown in Storybook, from the styles of the components. Run it after changing one: GitHub Actions fails when it is not up to date (`npm run tokens -- --check`).
- **size** fails when a component gets more than 5% larger than in `scripts/size-known.json`. If it is worth it, `npm run size -- --update` writes the new sizes.

## Styles

`src/styles/` has the files of the package: `core.scss` (needed), `reset.scss` and `utilities.scss` (optional). The components must look right without the reset, so each one starts with `shared/base.scss` in its `styleUrls`: add it to the new ones.

The Storybook toolbar switches light / dark mode, the primary and surface palettes, and French / English.

## What's inside

| Section     | Components |
| ----------- | ---------- |
| Icons       | All icons, searchable |
| Theme       | Logo, colors, ThemePanel |
| Actions     | Button, SpeedDial |
| Forms       | Input / textarea, InputNumber, InputMask, InputOtp, Password, SearchInput, InputChips, Autocomplete, Select (and MultiSelect with `multiple`), TreeSelect, CascadeSelect, CountrySelect, CurrencySelect, PhoneInput, Datepicker (and date ranges with `range`), TimePicker, ColorPicker, FileUpload, Checkbox, Radio, ToggleSwitch, SelectButton, Slider, Knob, RatingStars, DynamicForm (all of them, from a list of fields) |
| Overlays    | Dialog, ConfirmDialog, Drawer, BottomDrawer, Popover, Menu (submenus and right click), Tooltip, Toast, LoaderMask |
| Feedback    | Message, Empty, Skeleton, ProgressBar |
| Navigation  | Breadcrumb, Stepper, Sidebar, HeaderNav, CommandPalette |
| Charts      | BarChart, LineChart, PieChart |
| Display     | ScreenDisplay, Table, EditableTable, TreeTable, Paginator, NavTabs, Accordion, Panel, Card, Carousel, Image, Gallery, Tree, Organization, Timeline, PickList, Splitter, Divider, MeterGroup, Tag, Badge, Avatar, Icon, Country, Currency |

Files keep the same paths as in the original app (`src/app/components`, `src/app/shared/ui`, `src/app/themes`), so a component can be compared or copied between the two projects. Each story sits next to its component (`*.stories.ts`).

## Icons

The icon font uses the `mi` prefix: `<i class="mi mi-cart-1" aria-hidden="true"></i>`. Add `mi-spin` to rotate one. All of them are in the Icons story.

## Flags and currencies

`<m-country code="tn" />` shows the flag and the name of a country. The flags are in `public/flags` ([flag-icons](https://github.com/lipis/flag-icons), MIT): copy this folder to the `public` folder of an app that uses the component.

`<m-currency code="TND" />` does the same for the currencies, with the icons of `public/currencies`.

## Customize a component

Each component lists its variables (paddings, font sizes, colors, radius...) at the top of its styles, in `:where(:host)`. Any rule on its tag overrides them, for example in the global styles:

```scss
// Everywhere
m-panel {
  --m-panel-header-padding: 20px;
  --m-panel-label-font-size: 16px;
}

// One size or severity
m-button.sm {
  --m-btn-padding: 0.25rem 1rem;
}
```

For a single one: `<m-panel style="--m-panel-content-padding: 0">`. Set them on the component itself, not on a parent or `:root`: the component's own value would win.

## Use in an app

`npm install marauder-ui`, then follow [lib/README.md](lib/README.md), the page shown on npm.

## Release

Write what changes for the apps under **Unreleased** in [CHANGELOG.md](CHANGELOG.md), along with the change itself. Then, for a new version:

1. `npm run release -- minor` (or `patch`, `major`) raises the version and dates its changes in the changelog.
2. Commit, and merge into `main`.
3. On `main`: `git tag v0.2.0`, then `git push origin v0.2.0`.

The tag runs all the checks, publishes the package on npm, and writes the release on GitHub from the changelog (`.github/workflows/release.yml`).

**Once, before the first one:** on npmjs.com, in the settings of the package, add a trusted publisher: GitHub Actions, `ahmedyounsii` / `marauder-ui`, workflow `release.yml`. No token is needed.

The first stable version can't be 1.0.0: npm already had one with this name, in 2019, and never takes a number twice. The script checks it.

## License

MIT for the code, see [LICENSE](LICENSE). It does not cover the icons: [Solar Icon Set](https://www.figma.com/community/file/1166831539721848736) by 480 Design, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Converted to a font, with some icons renamed. The fonts and flags keep their own licenses too, next to their files.

## Differences from the original

- Toast: no longer tied to the router, chat and notifications. It emits `(viewLink)` when "View" is clicked.
- Icons: `sp-icon sp-*` is now `mi mi-*`.
- Buttons and text fields: the `<m-button>`, `<m-input>` and `<m-textarea>` components instead of native elements with classes.
- Prefixes: tags are `<m-*>`, the dark mode class `m-dark`, and CSS variables `--m-*`.
- LoaderMask: a spinner instead of the logo.
- Checkbox: the tick stays visible when a checked box is disabled.
- Translations: only the keys the components use, with a built-in translator (`LanguageService`, `mTranslate` pipe) instead of `@ngx-translate/core`. An app plugs its own library in with `provideUi({ translator })`.
