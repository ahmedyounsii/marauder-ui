import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  forwardRef,
  inject,
  input,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { searchable } from '../../shared/text/searchable';
import { PopoverComponent } from '../popover/popover.component';

// Options drawn at a time with [lazy]
const PAGE = 30;

let nextId = 0;

// Dropdown select working with [(ngModel)] / forms. [multiple] turns it into a multi select
// (array value, chips in the field, the list stays open).
// Options: objects read through optionLabel / optionValue, or plain values (label = value).
// Labels go through LanguageService.t, so translation keys work as labels.
// Custom rendering: <ng-template #item let-option> (list) and <ng-template #selectedItem let-option> (field).
// The list opens in the top layer (m-popover), above dialogs too.
// Keyboard: arrows / Home / End move in the list, Enter or Space picks, Escape closes, typing
// letters on the field jumps to the first option that starts with them, and Backspace removes
// the last chip (multiple) or the value ([showClear]).
@Component({
    selector: 'm-select',
    imports: [NgTemplateOutlet, UiTranslatePipe, PopoverComponent],
    templateUrl: './select.component.html',
    styleUrls: ['../../shared/base.scss', './select.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
      {
        provide: NG_VALUE_ACCESSOR,
        useExisting: forwardRef(() => SelectComponent),
        multi: true,
      },
    ],
    host: {
      '[class.fluid]': 'fluid()',
      '[class.disabled]': 'isDisabled()',
      '[class.open]': 'popover().open()',
    }
})
export class SelectComponent<T = any> implements ControlValueAccessor {
  private language = inject(LanguageService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly options = input<T[] | null | undefined>([]);
  readonly optionLabel = input<string>();
  readonly optionValue = input<string>();
  readonly placeholder = input('');
  readonly multiple = input(false, { transform: booleanAttribute });
  // Search field on top of the list
  readonly filter = input(false, { transform: booleanAttribute });
  // × button emptying the value (single select)
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input('');
  // Id of the field, for a <label for>
  readonly inputId = input<string>();
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });
  // Long lists: draws the first options only, then the next ones while scrolling
  readonly lazy = input(false, { transform: booleanAttribute });
  // Tick at the end of the selected option (single select)
  readonly showTick = input(true, { transform: booleanAttribute });

  readonly itemTpl = contentChild<TemplateRef<{ $implicit: T }>>('item');
  readonly selectedItemTpl = contentChild<TemplateRef<{ $implicit: T }>>('selectedItem');
  readonly popover = viewChild.required(PopoverComponent);
  private trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  readonly listId = `m-select-list-${nextId++}`;
  private readonly optionList = computed(() => this.options() ?? []);
  private value = signal<unknown>(null);
  private readonly formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  // Letters typed on the closed field, for the type-to-jump
  private typed = '';
  private typedAt = 0;
  readonly query = signal('');
  readonly active = signal(-1);

  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  readonly visibleOptions = computed(() => {
    const query = searchable(this.query().trim());
    const options = this.optionList();
    if (!query) return options;
    // First the ones with a word that starts with the search: "yen" is not "paraguayen"
    const starts: T[] = [];
    const others: T[] = [];
    for (const option of options) {
      const text = searchable(this.text(option));
      if (text.startsWith(query) || text.includes(` ${query}`)) starts.push(option);
      else if (text.includes(query)) others.push(option);
    }
    return [...starts, ...others];
  });

  // The ones in the page
  private readonly limit = signal(PAGE);
  readonly drawnOptions = computed(() =>
    this.lazy() ? this.visibleOptions().slice(0, this.limit()) : this.visibleOptions(),
  );

  readonly selectedOptions = computed(() => {
    const value = this.value();
    const options = this.optionList();
    if (this.multiple()) {
      const values = Array.isArray(value) ? value : [];
      return options.filter((o) => values.includes(this.valueOf(o)));
    }
    const match = options.find((o) => this.valueOf(o) === value);
    return match === undefined ? [] : [match];
  });

  readonly hasValue = computed(() => this.selectedOptions().length > 0);

  labelOf(option: T): string {
    const key = this.optionLabel();
    if (key && option && typeof option === 'object') {
      return String((option as Record<string, unknown>)[key] ?? '');
    }
    return String(option ?? '');
  }

  valueOf(option: T): unknown {
    const key = this.optionValue();
    if (key && option && typeof option === 'object') {
      return (option as Record<string, unknown>)[key];
    }
    return option;
  }

  isSelected(option: T): boolean {
    const value = this.value();
    const optionValue = this.valueOf(option);
    return this.multiple()
      ? Array.isArray(value) && value.includes(optionValue)
      : value === optionValue;
  }

  optionId(index: number) {
    return `${this.listId}-${index}`;
  }

  // Translated label, what the filter searches
  private text(option: T): string {
    const label = this.labelOf(option);
    return label ? this.language.t(label) : '';
  }

  toggle() {
    if (this.isDisabled()) return;
    if (this.popover().open()) this.close();
    else this.openList();
  }

  openList() {
    if (this.isDisabled() || this.popover().open()) return;
    this.query.set('');
    const selected = this.optionList().findIndex((o) => this.isSelected(o));
    this.active.set(selected >= 0 ? selected : 0);
    this.limit.set(PAGE);
    this.popover().show(this.host.nativeElement);
    this.scrollActiveIntoView();
  }

  close() {
    this.popover().hide();
  }

  // The popover closed (selection, outside click, Escape): focus comes back to the field
  // unless the user clicked somewhere else
  onClosed() {
    this.query.set('');
    this.onTouched();
    const focused = this.host.nativeElement.ownerDocument.activeElement;
    if (!focused || focused === focused.ownerDocument.body || this.host.nativeElement.contains(focused)) {
      this.trigger().nativeElement.focus({ preventScroll: true });
    }
  }

  select(option: T) {
    const optionValue = this.valueOf(option);
    if (this.multiple()) {
      const current = Array.isArray(this.value()) ? (this.value() as unknown[]) : [];
      this.emit(
        current.includes(optionValue)
          ? current.filter((v) => v !== optionValue)
          : [...current, optionValue],
      );
    } else {
      this.emit(optionValue);
      this.close();
    }
  }

  // × of a chip: removes it without opening the list
  remove(option: T, event: Event) {
    event.stopPropagation();
    if (this.isDisabled()) return;
    const current = Array.isArray(this.value()) ? (this.value() as unknown[]) : [];
    this.emit(current.filter((v) => v !== this.valueOf(option)));
  }

  clear(event: Event) {
    event.stopPropagation();
    this.emit(this.multiple() ? [] : null);
    this.trigger().nativeElement.focus();
  }

  onQuery(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
    this.active.set(0);
    this.limit.set(PAGE);
    this.scrollActiveIntoView();
  }

  // Next options, a little before the end of the list
  onScroll(event: Event) {
    const list = event.target as HTMLElement;
    if (list.scrollHeight - list.scrollTop - list.clientHeight < 200) this.drawUpTo(this.limit());
  }

  // Draws the option at this index, and a few more
  private drawUpTo(index: number) {
    if (index + PAGE / 2 > this.limit() && this.limit() < this.visibleOptions().length) {
      this.limit.set(index + PAGE);
    }
  }

  // Keyboard on the field or the search: arrows move in the list, Enter / Space pick
  onKeydown(event: KeyboardEvent) {
    const open = this.popover().open();
    const count = this.visibleOptions().length;
    const inSearch = event.target instanceof HTMLInputElement;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!open) return this.openList();
        if (!count) return;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        this.active.set((this.active() + step + count) % count);
        this.scrollActiveIntoView();
        return;
      }
      case 'Home':
      case 'End':
        if (!open || !count || inSearch) return;
        event.preventDefault();
        this.active.set(event.key === 'Home' ? 0 : count - 1);
        this.scrollActiveIntoView();
        return;
      case 'Enter':
      case ' ': {
        if (event.key === ' ' && inSearch) return;
        event.preventDefault();
        if (!open) return this.openList();
        const option = this.visibleOptions()[this.active()];
        if (option !== undefined) this.select(option);
        return;
      }
      case 'Tab':
        if (open) this.close();
        return;
      // On the field: the last chip goes (multiple), or the value with [showClear]
      case 'Backspace':
      case 'Delete': {
        if (inSearch || this.isDisabled() || !this.hasValue()) return;
        if (this.multiple()) {
          event.preventDefault();
          const current = Array.isArray(this.value()) ? (this.value() as unknown[]) : [];
          this.emit(current.slice(0, -1));
        } else if (this.showClear()) {
          event.preventDefault();
          this.emit(null);
        }
        return;
      }
      default:
        if (!inSearch && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          this.typeahead(event.key);
        }
    }
  }

  // "fr" typed quickly on the field: the first option starting with "fr", picked when the
  // list is closed (as a native <select>), made active when it is open
  private typeahead(key: string) {
    const now = Date.now();
    this.typed = (now - this.typedAt > 500 ? '' : this.typed) + key;
    this.typedAt = now;
    const typed = searchable(this.typed);
    const options = this.visibleOptions();
    const index = options.findIndex((option) => searchable(this.text(option)).startsWith(typed));
    if (index === -1) return;
    if (this.popover().open()) {
      this.active.set(index);
      this.scrollActiveIntoView();
    } else if (!this.multiple()) {
      this.emit(this.valueOf(options[index]));
    }
  }

  private scrollActiveIntoView() {
    this.drawUpTo(this.active());
    // After the list renders
    requestAnimationFrame(() => {
      this.host.nativeElement.ownerDocument
        .getElementById(this.optionId(this.active()))
        ?.scrollIntoView({ block: 'nearest' });
    });
  }

  private emit(value: unknown) {
    this.value.set(value);
    this.onChange(value);
  }

  writeValue(value: unknown) {
    this.value.set(value ?? (this.multiple() ? [] : null));
  }

  registerOnChange(fn: (value: unknown) => void) {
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
