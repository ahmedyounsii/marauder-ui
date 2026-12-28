import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  Output,
  signal,
} from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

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
};

// Builds options from values, labelled by a translation key per value
export const toSelectOptions = <T>(
  values: readonly T[],
  label: (value: T) => string,
): SelectButtonOption<T>[] => values.map((value) => ({ value, label: label(value) }));

// Single choice segmented control made of native buttons
@Component({
    selector: 'm-selectbutton',
    imports: [TranslatePipe],
    templateUrl: './selectbutton.component.html',
    styleUrl: './selectbutton.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
      role: 'group',
      '[class.fluid]': 'fluid',
      '[class.vertical]': "layout === 'vertical'",
      '[class.wrapped]': 'wrapped()',
      '[attr.aria-label]': 'ariaLabel || null',
    }
})
export class SelectButtonComponent<T = string> {
  @Input() options: SelectButtonOption<T>[] = [];
  @Input() value: T | null = null;
  @Input() ariaLabel = '';
  // Stretches the buttons to fill the available width
  @Input() fluid = false;
  // Vertical: the icon stacked above the label, e.g. light / dark / system
  @Input() layout: 'horizontal' | 'vertical' = 'horizontal';
  @Input() disabled = false;
  @Output() valueChange = new EventEmitter<T>();

  // True when the buttons no longer fit on one line: shown as separate buttons
  readonly wrapped = signal(false);

  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.checkWrapped());
      observer.observe(this.host.nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private checkWrapped() {
    const buttons = this.host.nativeElement.querySelectorAll('button');
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    this.wrapped.set(!!first && last.offsetTop > first.offsetTop);
  }

  select(value: T) {
    if (value !== this.value) this.valueChange.emit(value);
  }
}
