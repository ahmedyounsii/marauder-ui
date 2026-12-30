import { ChangeDetectionStrategy, Component, inject, DestroyRef, input, model } from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { InputComponent } from '../input/input.component';

// Wait for a pause in the typing before searching, instead of one request per key
const DEBOUNCE_MS = 300;

// Search field: [(value)] changes once the typing pauses
@Component({
    selector: 'm-search-input',
    imports: [InputComponent, UiTranslatePipe],
    templateUrl: './search-input.component.html',
    styleUrls: ['../../shared/base.scss', './search-input.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchInputComponent {
  readonly value = model('');
  // "Search..." in the current language by default
  readonly placeholder = input('');

  private timeout?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timeout));
  }

  onInput(value: string) {
    clearTimeout(this.timeout);
    this.timeout = setTimeout(() => this.value.set(value), DEBOUNCE_MS);
  }
}
