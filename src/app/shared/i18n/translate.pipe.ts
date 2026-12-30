import { inject, Pipe, PipeTransform } from '@angular/core';
import { LanguageService, UiTranslateParams } from '../../services/language.service';

// {{ 'common.close' | mTranslate }}: text of a key in the current language, see LanguageService.t.
// Not pure, so the texts follow the language; the lookup is a Map read.
@Pipe({ name: 'mTranslate', pure: false })
export class UiTranslatePipe implements PipeTransform {
  private readonly language = inject(LanguageService);

  transform(key: string | null | undefined, params?: UiTranslateParams): string {
    return this.language.t(key, params);
  }
}
