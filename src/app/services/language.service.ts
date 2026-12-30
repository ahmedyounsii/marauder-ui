import {
  DOCUMENT,
  EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  makeEnvironmentProviders,
  provideAppInitializer,
  signal,
} from '@angular/core';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';

export type Language = 'en' | 'fr';

export const LANGUAGES: Language[] = ['en', 'fr'];
export const DEFAULT_LANGUAGE: Language = 'en';

// Nested texts, as in src/app/i18n/en.json: { common: { close: 'Close' } }
export interface UiTranslations {
  [key: string]: string | UiTranslations;
}

export type UiTranslateParams = Record<string, unknown>;

// Text of a key from the app's own translation library, or null / undefined to use the
// built-in texts. To update the components when the language changes, read a signal in it.
export type UiTranslateFn = (key: string, params?: UiTranslateParams) => string | null | undefined;

export interface UiConfig {
  // Language of the built-in texts, of the country and currency names and of the dates
  lang?: Language | (string & {});
  // More languages, or other texts for 'en' / 'fr': { ar: { common: { close: 'إغلاق' } } }
  translations?: Record<string, UiTranslations>;
  // The app's translation library (ngx-translate, Transloco...). Runs in an injection context.
  translator?: () => UiTranslateFn;
}

// Texts built in the components, to merge into the app's own translation files
export const UI_TRANSLATIONS: Record<Language, UiTranslations> = { en, fr };

export const UI_CONFIG = new InjectionToken<UiConfig>('UI_CONFIG', {
  providedIn: 'root',
  factory: () => ({}),
});

// { common: { close: 'Close' } } to Map { 'common.close' => 'Close' }
function flatten(texts: UiTranslations, into = new Map<string, string>(), prefix = '') {
  for (const [key, value] of Object.entries(texts)) {
    if (typeof value === 'string') into.set(prefix + key, value);
    else flatten(value, into, `${prefix}${key}.`);
  }
  return into;
}

// 'Page {{page}}' with { page: 2 } gives 'Page 2'
function interpolate(text: string, params?: UiTranslateParams) {
  if (!params) return text;
  return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, name: string) =>
    name in params ? String(params[name] ?? '') : match,
  );
}

// Language and texts built in the components (close, search, password strength...)
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  private readonly config = inject(UI_CONFIG);
  private readonly custom = this.config.translator?.();
  private readonly texts = new Map<string, Map<string, string>>();

  readonly current = signal<Language | (string & {})>(this.config.lang ?? DEFAULT_LANGUAGE);

  constructor() {
    const languages = { ...UI_TRANSLATIONS, ...this.config.translations };
    for (const lang of Object.keys(languages)) {
      const texts = flatten(UI_TRANSLATIONS[lang as Language] ?? {});
      this.texts.set(lang, flatten(this.config.translations?.[lang] ?? {}, texts));
    }
  }

  use(lang: Language | (string & {})) {
    this.current.set(lang);
    this.document.documentElement.lang = lang;
  }

  // Text of a key in the current language. A text that is not a key comes back as it is,
  // so the labels given to the components can be keys or plain texts.
  t(key: string | null | undefined, params?: UiTranslateParams): string {
    if (!key) return '';
    const lang = this.current();
    const own = this.custom?.(key, params);
    if (own != null && own !== key) return own;
    const text =
      this.texts.get(lang)?.get(key) ??
      this.texts.get(lang.split('-')[0])?.get(key) ??
      this.texts.get(DEFAULT_LANGUAGE)?.get(key) ??
      key;
    return interpolate(text, params);
  }
}

// Everything the components need from the app root: add it to the providers of app.config.ts
export function provideUi(config: UiConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: UI_CONFIG, useValue: config },
    provideAppInitializer(() => {
      const language = inject(LanguageService);
      language.use(language.current());
    }),
  ]);
}
