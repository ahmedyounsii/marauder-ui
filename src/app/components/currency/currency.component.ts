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
import { currencyName } from './currencies';

export type CurrencySize = 'xs' | 'sm' | 'md' | 'lg';

// Icon (its symbol) and name of a currency, from its ISO code ("TND", "eur"). The name follows the
// language. The icons are the files of public/currencies, only loaded when they are on screen
@Component({
  selector: 'm-currency',
  template: `
    @if (missing()) {
      <span class="icon" [attr.role]="iconOnly() ? 'img' : null" [attr.aria-label]="iconOnly() ? label() : null"></span>
    } @else {
      <img
        class="icon"
        [src]="src()"
        [alt]="iconOnly() ? label() : ''"
        [title]="iconOnly() ? label() : ''"
        loading="lazy"
        (error)="missing.set(true)"
      />
    }
    @if (!iconOnly()) {
      <span class="name">{{ label() }}</span>
      @if (showCode()) {
        <span class="code">{{ code().toUpperCase() }}</span>
      }
    }
  `,
  styleUrls: ['../../shared/base.scss', './currency.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"size-" + size()' },
})
export class CurrencyComponent {
  readonly code = input.required<string>();
  // Instead of the name of the currency in the current language
  readonly name = input('');
  readonly size = input<CurrencySize>('md');
  // The code after the name: "Dinar tunisien TND"
  readonly showCode = input(false, { transform: booleanAttribute });
  // The name is then only read by screen readers and shown on hover
  readonly iconOnly = input(false, { transform: booleanAttribute });

  private readonly language = inject(LanguageService);

  protected readonly label = computed(
    () => this.name() || currencyName(this.code(), this.language.current()),
  );
  protected readonly src = computed(
    () => `currencies/${encodeURIComponent(this.code().toLowerCase())}.svg`,
  );
  // No icon for this code: a gray circle. Tried again when the code changes
  protected readonly missing = linkedSignal({ source: this.src, computation: () => false });
}
