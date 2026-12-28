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
| Foundations | Colors, icons (searchable), typography                                                                                               |
| Actions     | Button                                                                                                                               |
| Forms       | Input / textarea, InputNumber, Password, SearchInput, Select, Checkbox, ToggleSwitch, SelectButton, Slider, Knob, RatingStars |
| Overlays    | Dialog, ConfirmDialog, Drawer, BottomDrawer, Popover, Toast, LoaderMask                                                              |
| Feedback    | Message, Empty, Skeleton                                                                                                             |
| Display     | Table, Tag, Icon                                                                                                                     |

Files keep the same paths as in the original app (`src/app/components`, `src/app/shared/ui`, `src/app/themes`), so a component can be compared or copied between the two projects. Each story sits next to its component (`*.stories.ts`).

## Icons

The icon font uses the `mi` prefix: `<i class="mi mi-cart-1" aria-hidden="true"></i>`. Add `mi-spin` to rotate one. All of them are in the Foundations / Icons story.

## Use in an app

Add `provideUi()` (translations of the built-in texts) to the providers of `app.config.ts`, and the global styles listed in `angular.json`. `src/app/app.ts` shows the wiring, including the components mounted once and driven by a service: `<m-confirm-dialog />`, `<m-toast />` and `<m-loader-mask />`.

## Differences from the original

- Toast: no longer tied to the router, chat and notifications. It emits `(viewLink)` when "View" is clicked.
- Icons: `sp-icon sp-*` is now `mi mi-*`.
- Prefixes: tags are `<m-*>`, classes `m-*` (`m-btn`, `m-input`, `m-dark`...) and CSS variables `--m-*`.
- LoaderMask: a spinner instead of the logo.
- Checkbox: the tick stays visible when a checked box is disabled.
- Translations: only the keys the components use, with `@ngx-translate/core` 18.
