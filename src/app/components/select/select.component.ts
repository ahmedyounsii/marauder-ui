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
  numberAttribute,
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
// [virtualScroll]: lines drawn above and below the visible ones
const OVERSCAN = 6;

// Line of the list: an option with its place among the others, or the title of a group
type Line<T> = { group: string; id: string } | { option: T; index: number; groupId: string | null };

let nextId = 0;

// Dropdown select working with [(ngModel)] / forms. [multiple] turns it into a multi select
// (array value, chips in the field, the list stays open).
// Options: objects read through optionLabel / optionValue, or plain values (label = value).
// Labels go through LanguageService.t, so translation keys work as labels.
// Custom rendering: <ng-template #item let-option> (list) and <ng-template #selectedItem let-option> (field).
// Groups: [optionGroup] is the field with the name of the group of each option, or a function.
// Thousands of options: [virtualScroll] only draws the visible ones.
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
  // Puts the options together under titles: the field with the group of each one, or a function.
  // A text or a translation key. The options without a group come first
  readonly optionGroup = input<string | ((option: T) => string | null | undefined)>();
  // Thousands of options: only draws the visible ones, all [optionHeight] px high, on one line
  readonly virtualScroll = input(false, { transform: booleanAttribute });
  readonly optionHeight = input(34, { transform: numberAttribute });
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
    const found = this.foundOptions();
    if (!this.optionGroup()) return found;
    const groups = new Map<string, T[]>([['', []]]);
    for (const option of found) {
      const group = this.groupOf(option);
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group)!.push(option);
    }
    return [...groups.values()].flat();
  });

  private readonly foundOptions = computed(() => {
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
  private readonly drawnOptions = computed(() =>
    this.lazy() && !this.virtualScroll()
      ? this.visibleOptions().slice(0, this.limit())
      : this.visibleOptions(),
  );

  private groupOf(option: T): string {
    const group = this.optionGroup();
    if (!group) return '';
    if (typeof group === 'function') return group(option) ?? '';
    return String((option as Record<string, unknown> | null)?.[group] ?? '');
  }

  // The options and the titles of their groups
  private readonly lines = computed((): Line<T>[] => {
    const lines: Line<T>[] = [];
    let last = '';
    let groupId: string | null = null;
    this.drawnOptions().forEach((option, index) => {
      const group = this.groupOf(option);
      if (group !== last) {
        last = group;
        groupId = `${this.listId}-group-${index}`;
        lines.push({ group, id: groupId });
      }
      lines.push({ option, index, groupId });
    });
    return lines;
  });

  // [virtualScroll]: first line in view, and how many fit
  private readonly top = signal(0);
  private readonly fit = signal(12);
  private readonly range = computed(() => {
    const total = this.lines().length;
    if (!this.virtualScroll()) return { start: 0, end: total };
    const start = Math.max(0, Math.min(this.top(), total - this.fit()) - OVERSCAN);
    return { start, end: Math.min(total, this.top() + this.fit() + OVERSCAN) };
  });
  readonly shownLines = computed(() => this.lines().slice(this.range().start, this.range().end));
  // Heights of the lines left out above and below
  readonly gaps = computed(() => ({
    top: this.range().start * this.optionHeight(),
    bottom: (this.lines().length - this.range().end) * this.optionHeight(),
  }));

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
    const selected = this.visibleOptions().findIndex((o) => this.isSelected(o));
    this.active.set(selected >= 0 ? selected : 0);
    this.limit.set(PAGE);
    this.top.set(0);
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
    if (this.virtualScroll()) {
      this.fit.set(Math.ceil(list.clientHeight / this.optionHeight()) + 1);
      this.top.set(Math.floor(list.scrollTop / this.optionHeight()));
      return;
    }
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
      if (this.virtualScroll()) {
        this.scrollToActive();
        return;
      }
      this.host.nativeElement.ownerDocument
        .getElementById(this.optionId(this.active()))
        ?.scrollIntoView({ block: 'nearest' });
    });
  }

  // The active option may not be drawn yet: its place comes from its index
  private scrollToActive() {
    const list = this.host.nativeElement.ownerDocument.getElementById(this.listId);
    const line = this.lines().findIndex((l) => 'option' in l && l.index === this.active());
    if (!list || line < 0) return;
    const height = this.optionHeight();
    // The title of the group comes along with its first option
    const first = line === 1 && 'group' in this.lines()[0] ? 0 : line;
    const top = first * height;
    const space = parseFloat(getComputedStyle(list).paddingTop) * 2;
    const bottom = (line + 1) * height + space - list.clientHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop) list.scrollTop = bottom;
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
