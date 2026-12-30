import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

// Keyboard step of a separator, in percent of the splitter
const KEY_STEP = 5;

// One panel of m-splitter. The separator before it (from the second panel on) is drawn here too,
// so the panels and the separators sit side by side in the splitter.
@Component({
  selector: 'm-splitter-panel',
  imports: [UiTranslatePipe],
  template: `
    @if (index() > 0) {
      <div
        class="gutter"
        role="separator"
        tabindex="0"
        [attr.aria-orientation]="splitter.layout() === 'horizontal' ? 'vertical' : 'horizontal'"
        [attr.aria-label]="splitter.gutterLabel() || ('splitter.resize' | mTranslate)"
        [attr.aria-controls]="splitter.panelId(index() - 1)"
        [attr.aria-valuenow]="round(splitter.sizesShown()[index() - 1])"
        aria-valuemin="0"
        aria-valuemax="100"
        (pointerdown)="splitter.startDrag($event, index())"
        (keydown)="splitter.onGutterKeydown($event, index())"
      >
        <span class="handle" aria-hidden="true"></span>
      </div>
    }
    <div class="panel" [id]="splitter.panelId(index())" [style.flex-grow]="splitter.sizesShown()[index()]">
      <ng-content />
    </div>
  `,
  styleUrls: ['../../shared/base.scss', './splitter-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents', '[class.vertical]': "splitter.layout() === 'vertical'" },
})
export class SplitterPanelComponent {
  // First size in percent. Without it the panels share the space
  readonly size = input<number | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value === undefined || value === '' ? undefined : numberAttribute(value)),
  });
  // Smallest size in percent while resizing
  readonly minSize = input(10, { transform: numberAttribute });

  protected readonly splitter = inject<SplitterComponent>(forwardRef(() => SplitterComponent));
  readonly index = computed(() => this.splitter.panels().indexOf(this));

  protected round(value: number | undefined) {
    return value === undefined ? null : Math.round(value);
  }
}

let nextId = 0;

// Panels side by side (or stacked with layout="vertical") with separators to drag between them.
// [(sizes)] holds the size of each panel in percent. Keyboard: Tab reaches a separator, the arrows
// move it by 5%, Home and End to the smallest size of the panel before or after it.
@Component({
  selector: 'm-splitter',
  template: '<ng-content />',
  styleUrls: ['../../shared/base.scss', './splitter.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.vertical]': "layout() === 'vertical'",
  },
})
export class SplitterComponent {
  readonly layout = input<'horizontal' | 'vertical'>('horizontal');
  // Size of each panel in percent, e.g. [30, 70]. Empty: the [size] of the panels, or equal parts
  readonly sizes = model<number[]>([]);
  // Read by screen readers on the separators: "Resize the panels" in the current language by default
  readonly gutterLabel = input('');

  readonly panels = contentChildren(SplitterPanelComponent);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly id = `m-splitter-${nextId++}`;

  readonly sizesShown = computed(() => {
    const panels = this.panels();
    const sizes = this.sizes();
    if (sizes.length === panels.length) return sizes;
    const given = panels.map((panel) => panel.size());
    const rest = 100 - given.reduce<number>((sum, size) => sum + (size ?? 0), 0);
    const free = given.filter((size) => size === undefined).length;
    return given.map((size) => size ?? Math.max(0, rest) / (free || 1));
  });

  panelId(index: number) {
    return `${this.id}-panel-${index}`;
  }

  // Moves the separator before panel [index] by delta percent, within the smallest sizes
  private resize(index: number, delta: number, from = this.sizesShown()) {
    const panels = this.panels();
    const before = from[index - 1];
    const after = from[index];
    const pair = before + after;
    const min = panels[index - 1].minSize();
    const max = pair - panels[index].minSize();
    const size = Math.min(max, Math.max(min, before + delta));
    const sizes = [...from];
    sizes[index - 1] = size;
    sizes[index] = pair - size;
    this.sizes.set(sizes);
  }

  // Pixels of the splitter shared by the panels, without the separators
  private space(): number {
    const el = this.host.nativeElement;
    const horizontal = this.layout() === 'horizontal';
    const gutters = [...el.querySelectorAll<HTMLElement>(':scope > m-splitter-panel > .gutter')];
    const total = horizontal ? el.clientWidth : el.clientHeight;
    const used = gutters.reduce((sum, g) => sum + (horizontal ? g.offsetWidth : g.offsetHeight), 0);
    return Math.max(1, total - used);
  }

  startDrag(event: PointerEvent, index: number) {
    if (event.button !== 0) return;
    event.preventDefault();
    const gutter = event.currentTarget as HTMLElement;
    gutter.setPointerCapture(event.pointerId);
    gutter.focus();
    const horizontal = this.layout() === 'horizontal';
    const rtl = horizontal && getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const start = horizontal ? event.clientX : event.clientY;
    const from = this.sizesShown();
    const space = this.space();

    const move = (e: PointerEvent) => {
      const pixels = (horizontal ? e.clientX : e.clientY) - start;
      this.resize(index, ((rtl ? -pixels : pixels) / space) * 100, from);
    };
    const end = () => {
      gutter.removeEventListener('pointermove', move);
      gutter.removeEventListener('pointerup', end);
      gutter.removeEventListener('pointercancel', end);
    };
    gutter.addEventListener('pointermove', move);
    gutter.addEventListener('pointerup', end);
    gutter.addEventListener('pointercancel', end);
  }

  onGutterKeydown(event: KeyboardEvent, index: number) {
    const horizontal = this.layout() === 'horizontal';
    const rtl = horizontal && getComputedStyle(this.host.nativeElement).direction === 'rtl';
    const forward = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    const backward = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
    const sizes = this.sizesShown();
    const deltas: Record<string, number> = {
      [forward]: KEY_STEP,
      [backward]: -KEY_STEP,
      Home: -Infinity,
      End: Infinity,
    };
    const delta = deltas[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    const pair = sizes[index - 1] + sizes[index];
    this.resize(index, Number.isFinite(delta) ? delta : delta > 0 ? pair : -pair);
  }
}
