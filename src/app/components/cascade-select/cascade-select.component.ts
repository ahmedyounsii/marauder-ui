import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { searchable } from '../../shared/text/searchable';
import { PopoverComponent } from '../popover/popover.component';

export interface CascadeOption<T = any> {
  // Unique among all the levels
  value: T;
  // Text or translation key
  label: string;
  icon?: string;
  children?: CascadeOption<T>[];
  // false: has children that are not loaded yet. (loadChildren) asks the app for them
  leaf?: boolean;
  disabled?: boolean;
}

let nextId = 0;

// Field that picks step by step: a country, then a region, then a city. Each choice opens the next list
// beside it. Works with [(ngModel)] / forms, or alone with [(value)]: the value is the one of the last
// option. [selectParents] lets the user stop before the last list, with a double click or Space.
// It has the look of m-select, and its --m-select-* variables.
// Keyboard: up / down in a list, right opens the next one, left goes back, Enter picks or opens, letters
// jump, Escape closes.
@Component({
  selector: 'm-cascade-select',
  imports: [UiTranslatePipe, PopoverComponent],
  templateUrl: './cascade-select.component.html',
  styleUrls: [
    '../../shared/base.scss',
    '../select/select.component.scss',
    './cascade-select.component.scss',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CascadeSelectComponent),
      multi: true,
    },
  ],
  host: {
    '[class.fluid]': 'fluid()',
    '[class.disabled]': 'isDisabled()',
    '[class.invalid]': 'invalid()',
    '[class.open]': 'popover().open()',
  },
})
export class CascadeSelectComponent<T = any> implements ControlValueAccessor {
  readonly options = input<CascadeOption<T>[]>([]);
  readonly value = model<T | null>(null);
  // An option with children can be the value too
  readonly selectParents = input(false, { transform: booleanAttribute });
  // "Tunisia / Sousse / Hammam Sousse" in the field, or only the last one
  readonly showPath = input(true, { transform: booleanAttribute });
  readonly separator = input(' / ');
  // × button emptying the value
  readonly showClear = input(false, { transform: booleanAttribute });
  readonly placeholder = input('');
  readonly ariaLabel = input('');
  // Id of the field, for a <label for>
  readonly inputId = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  // Stretches the field to the available width
  readonly fluid = input(false, { transform: booleanAttribute });
  // An option with leaf: false was opened: give it its children, in a new [options] array
  readonly loadChildren = output<CascadeOption<T>>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly language = inject(LanguageService);
  protected readonly popover = viewChild.required(PopoverComponent);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly panelId = `m-cascade-select-${nextId++}`;

  // From the first list to the value
  protected readonly chosen = computed(() => {
    const value = this.value();
    return value === null || value === undefined ? [] : this.pathTo(value, this.options());
  });
  protected readonly text = computed(() => {
    const labels = this.chosen().map(({ label }) => this.language.t(label));
    return this.showPath() ? labels.join(this.separator()) : (labels.at(-1) ?? '');
  });

  // Values of the open options, one per list but the last. By value: [options] changes while loading
  private readonly opened = signal<readonly T[]>([]);
  protected readonly lists = computed(() => {
    const lists: { options: CascadeOption<T>[]; loading: boolean }[] = [
      { options: this.options(), loading: false },
    ];
    for (const value of this.opened()) {
      const option = lists.at(-1)!.options.find((other) => other.value === value);
      if (!option || !this.hasChildren(option)) break;
      lists.push({ options: option.children ?? [], loading: !option.children });
    }
    return lists;
  });
  // Option that Tab reaches, by list
  private readonly active = signal({ level: 0, index: 0 });

  // Letters typed quickly, for the type-to-jump
  private typed = '';
  private typedAt = 0;
  private onChange: (value: T | null) => void = () => {};
  private onTouched: () => void = () => {};

  private pathTo(value: T, options: CascadeOption<T>[]): CascadeOption<T>[] {
    for (const option of options) {
      if (option.value === value) return [option];
      const path = this.pathTo(value, option.children ?? []);
      if (path.length) return [option, ...path];
    }
    return [];
  }

  protected hasChildren(option: CascadeOption<T>): boolean {
    return !!option.children?.length || (option.leaf === false && !option.children);
  }

  protected isOpen(option: CascadeOption<T>, level: number): boolean {
    return this.opened()[level] === option.value && this.hasChildren(option);
  }

  protected isChosen(option: CascadeOption<T>): boolean {
    return this.chosen().includes(option);
  }

  protected isActive(level: number, index: number): boolean {
    const active = this.active();
    return active.level === level && active.index === index;
  }

  protected toggle() {
    if (this.popover().open()) this.popover().hide();
    else this.openPanel();
  }

  protected openPanel() {
    if (this.isDisabled() || this.popover().open()) return;
    const path = this.chosen();
    this.opened.set(path.slice(0, -1).map(({ value }) => value));
    this.popover().show(this.host.nativeElement);
    const level = Math.max(0, path.length - 1);
    const index = path.length ? this.lists()[level].options.indexOf(path[level]) : 0;
    this.focus(level, Math.max(0, index));
  }

  private focus(level: number, index: number) {
    this.active.set({ level, index });
    afterNextRender(
      () => {
        const list = this.host.nativeElement.querySelectorAll<HTMLElement>('.list')[level];
        const option = list?.querySelectorAll<HTMLElement>('.option')[index];
        option?.focus({ preventScroll: true });
        option?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      },
      { injector: this.injector },
    );
  }

  // Opens the next list. enter: with the focus on its first option
  private openNext(option: CascadeOption<T>, level: number, enter: boolean) {
    this.opened.set([...this.opened().slice(0, level), option.value]);
    if (!option.children) this.loadChildren.emit(option);
    if (enter && option.children?.length) this.focus(level + 1, 0);
  }

  protected pick(option: CascadeOption<T>, level: number, index: number) {
    if (option.disabled) return;
    this.active.set({ level, index });
    if (this.hasChildren(option)) this.openNext(option, level, false);
    else this.choose(option);
  }

  protected chooseParent(option: CascadeOption<T>) {
    if (!option.disabled && this.selectParents()) this.choose(option);
  }

  private choose({ value }: CascadeOption<T>) {
    this.emit(value);
    this.popover().hide();
  }

  protected onTriggerKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.openPanel();
    } else if ((event.key === 'Backspace' || event.key === 'Delete') && this.showClear()) {
      event.preventDefault();
      this.emit(null);
    }
  }

  protected onKeydown(event: KeyboardEvent, option: CascadeOption<T>, level: number, index: number) {
    const { options } = this.lists()[level];
    const rtl = getComputedStyle(this.host.nativeElement).direction === 'rtl';
    switch (event.key) {
      case 'ArrowDown':
        this.focus(level, (index + 1) % options.length);
        break;
      case 'ArrowUp':
        this.focus(level, (index - 1 + options.length) % options.length);
        break;
      case 'Home':
        this.focus(level, 0);
        break;
      case 'End':
        this.focus(level, options.length - 1);
        break;
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        if (!option.disabled && this.hasChildren(option)) this.openNext(option, level, true);
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft': {
        if (!level) break;
        const parent = this.opened()[level - 1];
        const parents = this.lists()[level - 1].options;
        this.opened.set(this.opened().slice(0, level - 1));
        this.focus(
          level - 1,
          parents.findIndex(({ value }) => value === parent),
        );
        break;
      }
      case 'Enter':
      case ' ':
        if (option.disabled) break;
        if (event.key === ' ' && this.selectParents()) this.choose(option);
        else if (this.hasChildren(option)) this.openNext(option, level, true);
        else this.choose(option);
        break;
      case 'Tab':
        this.popover().hide();
        return;
      default: {
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
        const now = Date.now();
        this.typed = (now - this.typedAt > 500 ? '' : this.typed) + searchable(event.key);
        this.typedAt = now;
        const found = options.findIndex(({ label }) =>
          searchable(this.language.t(label)).startsWith(this.typed),
        );
        if (found >= 0) this.focus(level, found);
      }
    }
    event.preventDefault();
  }

  protected clear(event: Event) {
    event.stopPropagation();
    this.emit(null);
    this.trigger().nativeElement.focus();
  }

  private emit(value: T | null) {
    this.value.set(value);
    this.onChange(value);
  }

  // The focus comes back to the field, unless the user clicked somewhere else
  protected onClosed() {
    this.onTouched();
    const host = this.host.nativeElement;
    const focused = host.ownerDocument.activeElement;
    if (!focused || focused === host.ownerDocument.body || host.contains(focused)) {
      this.trigger().nativeElement.focus({ preventScroll: true });
    }
  }

  writeValue(value: T | null) {
    this.value.set(value ?? null);
  }

  registerOnChange(fn: (value: T | null) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}
