import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { PopoverComponent } from '../popover/popover.component';
import { treePath } from '../tree/tree-nodes';
import { TreeComponent, type TreeKey, type TreeNode } from '../tree/tree.component';

// A key, or an array of them with 'multiple' and 'checkbox'
export type TreeSelectValue = TreeKey | TreeKey[] | null;

let nextId = 0;

// Field that picks in a tree: a category, a folder, the teams of a company. Works with [(ngModel)] /
// forms, or alone with [(value)]: the value is the key of the node, or an array of keys.
// selectionMode: 'single', 'multiple' (a click adds or takes out), or 'checkbox' (a parent ticks all its
// children, and the field shows the parent alone).
// The nodes are the ones of m-tree, also with children to load on (expand).
// It has the look of m-select, and its --m-select-* variables.
// Keyboard: Enter, Space or the down arrow opens; then the keys of m-tree. Escape closes.
@Component({
  selector: 'm-tree-select',
  imports: [UiTranslatePipe, PopoverComponent, TreeComponent],
  templateUrl: './tree-select.component.html',
  styleUrls: [
    '../../shared/base.scss',
    '../select/select.component.scss',
    './tree-select.component.scss',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TreeSelectComponent),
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
export class TreeSelectComponent implements ControlValueAccessor {
  readonly nodes = input<TreeNode<any>[]>([]);
  readonly value = model<TreeSelectValue>(null);
  readonly selectionMode = input<'single' | 'multiple' | 'checkbox'>('single');
  // Open nodes of the tree
  readonly expandedKeys = model<TreeKey[]>([]);
  // Search field on top of the tree
  readonly filter = input(false, { transform: booleanAttribute });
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
  // A node was opened: load its children here when they come from a server
  readonly expand = output<TreeNode<any>>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly popover = viewChild.required(PopoverComponent);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly panelId = `m-tree-select-${nextId++}`;

  protected readonly keys = computed((): TreeKey[] => {
    const value = this.value();
    return value === null || value === undefined ? [] : Array.isArray(value) ? value : [value];
  });

  // Chips of the field. A ticked parent stands for everything under it
  protected readonly chosen = computed((): TreeNode<any>[] => {
    const keys = new Set(this.keys());
    const chosen: TreeNode<any>[] = [];
    const walk = (nodes: TreeNode<any>[]) => {
      for (const node of nodes) {
        const has = keys.has(node.key);
        if (has) chosen.push(node);
        if (!has || this.selectionMode() !== 'checkbox') walk(node.children ?? []);
      }
    };
    walk(this.nodes());
    return chosen;
  });

  private onChange: (value: TreeSelectValue) => void = () => {};
  private onTouched: () => void = () => {};

  protected toggle() {
    if (this.popover().open()) this.popover().hide();
    else this.openPanel();
  }

  protected openPanel() {
    if (this.isDisabled() || this.popover().open()) return;
    // The chosen nodes are in view
    const parents = this.chosen().flatMap(({ key }) =>
      (treePath(this.nodes(), key) ?? []).slice(0, -1).map((node) => node.key),
    );
    const missing = parents.filter((key) => !this.expandedKeys().includes(key));
    if (missing.length) this.expandedKeys.update((keys) => [...new Set([...keys, ...missing])]);
    this.popover().show(this.host.nativeElement);
  }

  protected onKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.openPanel();
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      const last = this.chosen().at(-1);
      if (!last || this.isDisabled()) return;
      if (this.selectionMode() !== 'single') {
        event.preventDefault();
        this.take(last);
      } else if (this.showClear()) {
        event.preventDefault();
        this.emit([]);
      }
    }
  }

  // The tree with 'multiple' replaces the selection on a click, as a list of files. In a field, a click
  // adds a node or takes it out
  protected onSelection(keys: TreeKey[]) {
    if (this.selectionMode() !== 'multiple') this.emit(keys);
  }

  protected onPick({ key }: TreeNode<any>) {
    if (this.selectionMode() === 'single') {
      this.popover().hide();
    } else if (this.selectionMode() === 'multiple') {
      const keys = this.keys();
      this.emit(keys.includes(key) ? keys.filter((other) => other !== key) : [...keys, key]);
    }
  }

  // × of a chip, without opening the tree
  protected remove(node: TreeNode<any>, event: Event) {
    event.stopPropagation();
    if (!this.isDisabled()) this.take(node);
  }

  private take(node: TreeNode<any>) {
    const gone = new Set<TreeKey>([node.key]);
    if (this.selectionMode() === 'checkbox') {
      const walk = (children: TreeNode<any>[] = []) =>
        children.forEach((child) => {
          gone.add(child.key);
          walk(child.children);
        });
      walk(node.children);
    }
    this.emit(this.keys().filter((key) => !gone.has(key)));
  }

  protected clear(event: Event) {
    event.stopPropagation();
    this.emit([]);
    this.trigger().nativeElement.focus();
  }

  private emit(keys: TreeKey[]) {
    const value = this.selectionMode() === 'single' ? (keys[0] ?? null) : keys;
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

  writeValue(value: TreeSelectValue) {
    this.value.set(value ?? (this.selectionMode() === 'single' ? null : []));
  }

  registerOnChange(fn: (value: TreeSelectValue) => void) {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void) {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean) {
    this.formDisabled.set(disabled);
  }
}
