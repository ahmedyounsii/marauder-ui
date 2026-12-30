import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { searchable } from '../../shared/text/searchable';
import { PopoverComponent } from '../popover/popover.component';

let nextId = 0;


// Text field that suggests [options] while typing, working with [(ngModel)] / forms or [(value)].
// The value is the picked option, or what is typed unless [forceSelection].
// Options from a server: [filter]="false", load them on (search), set [options] and [loading].
// Objects: optionLabel names the text to show and search.
// Keyboard: down / up move in the suggestions (Alt + down opens them), Enter picks, Escape closes,
// then empties the field. Custom rendering: <ng-template #item let-option>.
@Component({
  selector: 'm-autocomplete',
  imports: [NgTemplateOutlet, UiTranslatePipe, PopoverComponent],
  templateUrl: './autocomplete.component.html',
  styleUrls: ['../../shared/base.scss', './autocomplete.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => AutocompleteComponent),
      multi: true,
    },
  ],
  host: {
    '[class.fluid]': 'fluid()',
    '[class.disabled]': 'isDisabled()',
    '[class.invalid]': 'invalid()',
  },
})
export class AutocompleteComponent<T = unknown> implements ControlValueAccessor {
  readonly value = model<T | string | null>(null);
  readonly options = input<T[] | null | undefined>([]);
  readonly optionLabel = input<string>();
  // Filters [options] with what is typed; false when the app filters them (server search)
  readonly filter = input(true, { transform: booleanAttribute });
  // Only an option can be the value: the typed text goes away on blur when it matches none
  readonly forceSelection = input(false, { transform: booleanAttribute });
  // Letters before the suggestions open
  readonly minLength = input(1, { transform: numberAttribute });
  // Milliseconds after the last key before (search)
  readonly delay = input(300, { transform: numberAttribute });
  // Most suggestions shown
  readonly limit = input(50, { transform: numberAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly placeholder = input('');
  readonly icon = input('mi mi-search-1');
  readonly inputId = input('');
  readonly ariaLabel = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });
  // What is typed, after [delay]: load the options here when they come from a server
  readonly search = output<string>();
  readonly optionSelect = output<T>();

  readonly itemTpl = contentChild<TemplateRef<{ $implicit: T }>>('item');
  protected readonly popover = viewChild.required(PopoverComponent);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly language = inject(LanguageService);

  protected readonly listId = `m-autocomplete-list-${nextId++}`;
  protected readonly query = signal('');
  protected readonly active = signal(-1);
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  private timer?: ReturnType<typeof setTimeout>;

  private onChange: (value: T | string | null) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly suggestions = computed(() => {
    const options = this.options() ?? [];
    const query = searchable(this.query().trim());
    if (!this.filter() || !query) return options.slice(0, this.limit());
    // First the ones with a word that starts with the search
    const starts: T[] = [];
    const others: T[] = [];
    for (const option of options) {
      const text = searchable(this.labelOf(option));
      if (text.startsWith(query) || text.includes(` ${query}`)) starts.push(option);
      else if (text.includes(query)) others.push(option);
    }
    return [...starts, ...others].slice(0, this.limit());
  });

  // "5 results", read by screen readers while the list is open
  protected readonly status = computed(() => {
    if (!this.popover().open() || this.loading()) return '';
    const count = this.suggestions().length;
    if (!count) return this.language.t('common.noResults');
    return count === 1 ? this.language.t('common.oneResult') : this.language.t('common.results', { count });
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  labelOf(option: T | string | null | undefined): string {
    if (option === null || option === undefined) return '';
    const key = this.optionLabel();
    if (key && typeof option === 'object') {
      return this.language.t(String((option as Record<string, unknown>)[key] ?? ''));
    }
    return this.language.t(String(option));
  }

  protected optionId(index: number) {
    return `${this.listId}-${index}`;
  }

  protected onInput(event: Event) {
    const text = (event.target as HTMLInputElement).value;
    this.query.set(text);
    this.active.set(-1);
    if (!this.forceSelection()) this.emit(text || null);
    clearTimeout(this.timer);
    if (text.trim().length < this.minLength()) {
      this.close();
      return;
    }
    this.openList();
    this.timer = setTimeout(() => this.search.emit(text), this.filter() ? 0 : this.delay());
  }

  private openList() {
    if (this.isDisabled() || this.popover().open()) return;
    this.popover().show(this.host.nativeElement);
  }

  close() {
    this.popover().hide();
  }

  protected pick(option: T) {
    this.query.set(this.labelOf(option));
    this.emit(option);
    this.optionSelect.emit(option);
    this.close();
  }

  protected onKeydown(event: KeyboardEvent) {
    const open = this.popover().open();
    const count = this.suggestions().length;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!open) {
          this.openList();
          if (event.altKey) return;
        }
        if (!count) return;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        this.active.set((this.active() + step + count) % count);
        this.scrollActiveIntoView();
        return;
      }
      case 'Enter': {
        if (!open || this.active() < 0) return;
        event.preventDefault();
        const option = this.suggestions()[this.active()];
        if (option !== undefined) this.pick(option);
        return;
      }
      case 'Escape':
        // Closed already (the popover handles Escape while open): empties the field
        if (!open && this.query()) {
          event.preventDefault();
          this.query.set('');
          this.emit(null);
        }
        return;
      case 'Tab':
        if (open) this.close();
        return;
    }
  }

  protected onBlur() {
    if (this.popover().open()) return;
    this.settle();
  }

  protected onClosed() {
    this.active.set(-1);
    const focused = this.host.nativeElement.ownerDocument.activeElement;
    if (!this.host.nativeElement.contains(focused)) this.settle();
  }

  // Leaving the field: with [forceSelection], a text that is no option goes away
  private settle() {
    this.onTouched();
    if (!this.forceSelection()) return;
    const text = this.query();
    const value = this.value();
    if (value !== null && this.labelOf(value) === text) return;
    const match = (this.options() ?? []).find(
      (option) => searchable(this.labelOf(option)) === searchable(text.trim()),
    );
    if (match !== undefined) {
      this.pick(match);
    } else {
      this.query.set('');
      this.emit(null);
    }
  }

  private scrollActiveIntoView() {
    requestAnimationFrame(() =>
      this.host.nativeElement.ownerDocument
        .getElementById(this.optionId(this.active()))
        ?.scrollIntoView({ block: 'nearest' }),
    );
  }

  private emit(value: T | string | null) {
    if (value === this.value()) return;
    this.value.set(value);
    this.onChange(value);
  }

  writeValue(value: T | string | null) {
    this.value.set(value ?? null);
    this.query.set(this.labelOf(value));
  }

  registerOnChange(fn: (value: T | string | null) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
    if (disabled && this.popover().open()) this.close();
  }
}
