import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  model,
} from '@angular/core';
import { focusByArrow } from '../../shared/a11y/keyboard';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

export type SelectButtonOption<T = string> = {
  // Translation key (or plain text)
  label: string;
  value: T;
  // Icon class shown before the label, e.g. 'mi mi-users-group'
  icon?: string;
  // CSS font size of the icon, e.g. '18px' (default 14px)
  iconSize?: string;
  // Badge after the label, hidden when 0 or missing
  count?: number;
  // Cannot be picked
  disabled?: boolean;
};

// Builds options from values, labelled by a translation key per value
export const toSelectOptions = <T>(
  values: readonly T[],
  label: (value: T) => string,
): SelectButtonOption<T>[] => values.map((value) => ({ value, label: label(value) }));

// Single choice segmented control made of native buttons, with [(value)].
// Tab reaches the group, the arrows / Home / End move between its buttons, Enter or Space picks one.
@Component({
    selector: 'm-selectbutton',
    imports: [UiTranslatePipe],
    templateUrl: './selectbutton.component.html',
    styleUrls: ['../../shared/base.scss', './selectbutton.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
      role: 'group',
      '[class.fluid]': 'fluid()',
      '[class.vertical]': "layout() === 'vertical'",
      '[attr.aria-label]': 'ariaLabel() || null',
      '(keydown)': 'onKeydown($event)',
    }
})
export class SelectButtonComponent<T = string> {
  readonly options = input<SelectButtonOption<T>[]>([]);
  readonly value = model<T | null>(null);
  readonly ariaLabel = input('');
  // Stretches the buttons to fill the available width
  readonly fluid = input(false, { transform: booleanAttribute });
  // Vertical: the icon stacked above the label, e.g. light / dark / system
  readonly layout = input<'horizontal' | 'vertical'>('horizontal');
  readonly disabled = input(false, { transform: booleanAttribute });

  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  // Only the picked button (or the first) is in the Tab order, the arrows reach the others
  protected tabIndex(index: number): number {
    const options = this.options();
    const picked = options.findIndex((option) => option.value === this.value() && !option.disabled);
    const first = options.findIndex((option) => !option.disabled);
    return index === (picked === -1 ? first : picked) ? 0 : -1;
  }

  select(value: T) {
    if (value !== this.value()) this.value.set(value);
  }

  protected onKeydown(event: KeyboardEvent) {
    focusByArrow(event, [...this.host.nativeElement.querySelectorAll<HTMLElement>('button:not(:disabled)')]);
  }
}
