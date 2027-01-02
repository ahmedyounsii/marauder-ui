import { computed, inject, type Signal, signal } from '@angular/core';
import { LanguageService } from '../../services/language.service';
import type { ChartConfig, ChartTable, ChartTooltip } from './charts';

// What every chart does: its texts, and the value picked with the pointer or the keyboard
export abstract class ChartBase<C extends ChartConfig> {
  abstract readonly config: Signal<C>;
  // Number of slices or labels to go through
  protected abstract readonly count: Signal<number>;
  protected abstract readonly empty: Signal<boolean>;
  protected abstract readonly tooltip: Signal<ChartTooltip | null>;
  protected abstract readonly table: Signal<ChartTable>;

  protected readonly language = inject(LanguageService);

  private readonly picked = signal<number | null>(null);
  private readonly withKeyboard = signal(false);
  // The data can get shorter while a value is picked
  protected readonly active = computed(() => {
    const picked = this.picked();
    return picked !== null && picked < this.count() ? picked : null;
  });

  protected readonly name = computed(() =>
    this.text(this.config().title || this.config().ariaLabel || 'chart.label'),
  );
  protected readonly format = computed(() => {
    const format = this.config().format;
    if (typeof format === 'function') return format;
    const numbers = new Intl.NumberFormat(this.language.current(), format);
    return (value: number) => numbers.format(value);
  });
  // Read aloud while the arrows go through the values
  protected readonly status = computed(() => {
    const tooltip = this.withKeyboard() ? this.tooltip() : null;
    if (!tooltip) return '';
    return `${tooltip.title}: ${tooltip.rows.map(({ name, value }) => `${name} ${value}`).join(', ')}`;
  });

  protected text(key: string | number): string {
    return this.language.t(String(key));
  }

  protected pick(index: number | null) {
    this.withKeyboard.set(false);
    this.picked.set(index);
  }

  // A finger leaves the screen after each tap: the tooltip stays until the chart loses the focus
  protected onLeave(event: PointerEvent) {
    if (event.pointerType !== 'touch') this.pick(null);
  }

  protected onFocus(event: FocusEvent) {
    if ((event.target as Element).matches(':focus-visible')) this.goTo(this.active() ?? 0);
  }

  protected onKeydown(event: KeyboardEvent) {
    const active = this.active();
    const last = this.count() - 1;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Escape' && active !== null) {
      // Not the dialog around the chart
      event.stopPropagation();
      this.pick(null);
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      this.goTo(active === null ? 0 : Math.min(last, active + 1));
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      this.goTo(active === null ? last : Math.max(0, active - 1));
    } else if (event.key === 'Home') this.goTo(0);
    else if (event.key === 'End') this.goTo(last);
    else return;
    event.preventDefault();
  }

  private goTo(index: number) {
    this.withKeyboard.set(true);
    this.picked.set(index);
  }
}
