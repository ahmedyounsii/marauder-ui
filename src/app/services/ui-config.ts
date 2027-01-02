import { InjectionToken } from '@angular/core';
import type { SurfaceColor, ThemePrimary } from '../themes/palettes';
import type { Language, UiTranslateFn, UiTranslations } from './language.service';
import type { ThemeMode } from './theme.service';

// Theme of the app until the user picks another one
export interface UiTheme {
  // The brand color ('#7c3aed', any CSS hex color), the name of a palette ('blue'), or your own
  // shades: { 50: '#f5f3ff', ... 950: '#2e1065' }
  primary?: ThemePrimary;
  surface?: SurfaceColor;
  mode?: ThemeMode;
}

export interface UiConfig {
  // Language of the built-in texts, of the country and currency names and of the dates
  lang?: Language | (string & {});
  // More languages, or other texts for 'en' / 'fr': { ar: { common: { close: 'إغلاق' } } }
  translations?: Record<string, UiTranslations>;
  // The app's translation library (ngx-translate, Transloco...). Runs in an injection context.
  translator?: () => UiTranslateFn;
  // Brand color, surface color and mode
  theme?: UiTheme;
}

export const UI_CONFIG = new InjectionToken<UiConfig>('UI_CONFIG', {
  providedIn: 'root',
  factory: () => ({}),
});
