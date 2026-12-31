# Changelog

What changes for the apps that use `marauder-ui`. The versions follow [Semantic Versioning](https://semver.org): until the first stable one, a minor version (0.2, 0.3) can break something, and says so under **Breaking**.

## Unreleased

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
