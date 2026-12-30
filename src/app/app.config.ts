import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideUi } from './services/language.service';

export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideUi({ lang: 'fr' })],
};
