import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { countryName } from './countries';

export type CountrySize = 'xs' | 'sm' | 'md' | 'lg';

// Flag and name of a country, from its ISO code ("tn", "FR"). The name follows the language.
// The flags are the files of public/flags (flag-icons, MIT), only loaded when they are on screen.
// It has more than the ISO ones, e.g. "gb-eng" or "arab": give them a [name]
@Component({
  selector: 'm-country',
  template: `
    @if (missing()) {
      <span class="flag" [attr.role]="flagOnly() ? 'img' : null" [attr.aria-label]="flagOnly() ? label() : null"></span>
    } @else {
      <img
        class="flag"
        [src]="src()"
        [alt]="flagOnly() ? label() : ''"
        [title]="flagOnly() ? label() : ''"
        loading="lazy"
        (error)="missing.set(true)"
      />
    }
    @if (!flagOnly()) {
      <span class="name">{{ label() }}</span>
    }
  `,
  styleUrls: ['../../shared/base.scss', './country.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"size-" + size()' },
})
export class CountryComponent {
  readonly code = input.required<string>();
  // Instead of the name of the country in the current language
  readonly name = input('');
  readonly size = input<CountrySize>('md');
  // The name is then only read by screen readers and shown on hover
  readonly flagOnly = input(false, { transform: booleanAttribute });

  private readonly language = inject(LanguageService);

  protected readonly label = computed(
    () => this.name() || countryName(this.code(), this.language.current()),
  );
  protected readonly src = computed(
    () => `flags/${encodeURIComponent(this.code().toLowerCase())}.svg`,
  );
  // No flag for this code: a gray box. Tried again when the code changes
  protected readonly missing = linkedSignal({ source: this.src, computation: () => false });
}
