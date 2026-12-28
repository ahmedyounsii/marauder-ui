import {
  DOCUMENT,
  EnvironmentProviders,
  inject,
  Injectable,
  makeEnvironmentProviders,
  provideAppInitializer,
  signal,
} from '@angular/core';
import {
  provideTranslateLoader,
  provideTranslateService,
  TranslateLoader,
  TranslateService,
  TranslationObject,
} from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import en from '../i18n/en.json';
import fr from '../i18n/fr.json';

export type Language = 'en' | 'fr';

export const LANGUAGES: Language[] = ['en', 'fr'];
export const DEFAULT_LANGUAGE: Language = 'fr';

const TRANSLATIONS: Record<Language, TranslationObject> = { en, fr };

// Translations are bundled instead of fetched, so raw keys never flash on screen
export class BundledTranslateLoader implements TranslateLoader {
  getTranslation(lang: string): Observable<TranslationObject> {
    return of(TRANSLATIONS[lang as Language] ?? TRANSLATIONS[DEFAULT_LANGUAGE]);
  }
}

// Language of the texts built in the components (close, search, password strength...)
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private translate = inject(TranslateService);
  private document = inject(DOCUMENT);

  readonly current = signal<Language>(DEFAULT_LANGUAGE);

  use(lang: Language) {
    this.translate.use(lang);
    this.current.set(lang);
    this.document.documentElement.lang = lang;
  }
}

// Everything the components need from the app root: add it to the providers of app.config.ts
export function provideUi(lang: Language = DEFAULT_LANGUAGE): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideTranslateService({
      fallbackLang: DEFAULT_LANGUAGE,
      loader: provideTranslateLoader(BundledTranslateLoader),
    }),
    provideAppInitializer(() => inject(LanguageService).use(lang)),
  ]);
}
