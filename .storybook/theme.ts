import { create } from 'storybook/theming/create';
import { applyPrimary, parsePrimary } from '../src/app/themes/brand-color';
import { DEFAULT_PRIMARY_COLOR, DEFAULT_SURFACE_COLOR } from '../src/app/themes/palettes';

// Storybook theme built from the --m-* tokens of themes/colors.scss, for the globals picked in the
// toolbar. Used by Storybook's own UI (manager.ts) and by the docs pages (preview.ts)
export type Globals = Record<string, string | undefined>;

const root = document.documentElement;
export const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

// Storybook computes shades from its theme colors, so it needs their values, not var(--m-...)
export function createTheme({ mode, primary, surface }: Globals) {
  const dark = mode === 'system' ? systemDark.matches : mode === 'dark';
  root.classList.toggle('m-dark', dark);
  applyPrimary(document, parsePrimary(primary) ?? DEFAULT_PRIMARY_COLOR);
  root.setAttribute('data-surface', surface ?? DEFAULT_SURFACE_COLOR);

  const styles = getComputedStyle(root);
  const token = (name: string) => styles.getPropertyValue(`--m-${name}`).trim();

  return create({
    base: dark ? 'dark' : 'light',
    brandTitle: 'marauder ui',
    brandUrl: './',
    brandTarget: '_self',
    brandImage: dark ? './logo/marauder-ui-dark.svg' : './logo/marauder-ui.svg',

    colorPrimary: token('primary-color'),
    colorSecondary: token('primary-color'),

    appBg: token('surface-50'),
    appContentBg: token('surface-0'),
    appPreviewBg: token('surface-0'),
    appHoverBg: token('surface-200'),
    appBorderColor: token('surface-200'),

    textColor: token('surface-900'),
    textInverseColor: token('surface-0'),
    textMutedColor: token('surface-600'),

    barBg: token('surface-0'),
    barTextColor: token('surface-600'),
    barHoverColor: token('primary-700'),
    barSelectedColor: token('primary-700'),

    buttonBg: token('surface-50'),
    buttonBorder: token('surface-200'),
    booleanBg: token('surface-100'),
    booleanSelectedBg: token('surface-0'),
    inputBg: token('surface-0'),
    inputBorder: token('surface-300'),
    inputTextColor: token('surface-900'),
  });
}
