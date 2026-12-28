<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logo/marauder-ui-dark.svg">
  <img src="public/logo/marauder-ui.svg" alt="marauder ui" height="64">
</picture>

# @marauder/ui

Angular 22 UI components, with their Storybook 11 catalogue.

## Run

Needs Node.js 22.22.3+, 24.15+ or 26+ (check with `node -v`).

```bash
npm install
npm run storybook        # catalogue, http://localhost:6006
npm start                # small demo page, http://localhost:4200
npm run build-storybook  # static site in storybook-static/
```

The Storybook toolbar switches light / dark mode, the primary and surface palettes, and French / English.

## What's inside

| Section     | Components                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Foundations | Colors, icons (searchable), typography, ThemePanel                                                                                   |
| Actions     | Button                                                                                                                               |
| Forms       | Input / textarea, InputNumber, Password, SearchInput, Select, CountrySelect, CurrencySelect, Checkbox, ToggleSwitch, SelectButton, Slider, Knob, RatingStars |
| Overlays    | Dialog, ConfirmDialog, Drawer, BottomDrawer, Popover, Toast, LoaderMask                                                              |
| Feedback    | Message, Empty, Skeleton                                                                                                             |
| Display     | Table, Accordion, Panel, Tag, Icon, Country, Currency                                                                                                     |

Files keep the same paths as in the original app (`src/app/components`, `src/app/shared/ui`, `src/app/themes`), so a component can be compared or copied between the two projects. Each story sits next to its component (`*.stories.ts`).

## Icons

The icon font uses the `mi` prefix: `<i class="mi mi-cart-1" aria-hidden="true"></i>`. Add `mi-spin` to rotate one. All of them are in the Foundations / Icons story.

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

Add `provideUi()` (translations of the built-in texts) to the providers of `app.config.ts`, and the global styles listed in `angular.json`. `src/app/app.ts` shows the wiring, including the components mounted once and driven by a service: `<m-confirm-dialog />`, `<m-toast />` and `<m-loader-mask />`.

## Differences from the original

- Toast: no longer tied to the router, chat and notifications. It emits `(viewLink)` when "View" is clicked.
- Icons: `sp-icon sp-*` is now `mi mi-*`.
- Buttons and text fields: the `<m-button>`, `<m-input>` and `<m-textarea>` components instead of native elements with classes.
- Prefixes: tags are `<m-*>`, the dark mode class `m-dark`, and CSS variables `--m-*`.
- LoaderMask: a spinner instead of the logo.
- Checkbox: the tick stays visible when a checked box is disabled.
- Translations: only the keys the components use, with `@ngx-translate/core` 18.
