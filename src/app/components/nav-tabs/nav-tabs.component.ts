import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  type Signal,
  signal,
  viewChild,
} from '@angular/core';

let nextId = 0;

// One tab: its button is drawn by m-nav-tabs, its content is shown while it is selected.
// Without content, the tabs are only a navigation: follow (valueChange) of m-nav-tabs
@Component({
  selector: 'm-nav-tab',
  template: '<ng-content />',
  styleUrl: '../../shared/base.scss',
  styles: `
    :host {
      display: block;
      padding: var(--m-nav-tabs-content-padding);
      font-size: var(--m-nav-tabs-content-font-size);
      color: var(--m-nav-tabs-content-color);

      &:focus-visible {
        outline: 2px solid var(--m-nav-tabs-focus-color);
        outline-offset: -2px;
      }
    }

    /* The top is the line under the tabs */
    :host(.block) {
      border: var(--m-nav-tabs-content-border);
      border-top: none;
      border-radius: 0 0 var(--m-nav-tabs-content-radius) var(--m-nav-tabs-content-radius);
    }

    :host([hidden]),
    :host(:empty) {
      display: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'tabpanel',
    tabindex: '0',
    '[id]': 'id',
    '[attr.aria-labelledby]': "id + '-tab'",
    '[hidden]': '!selected()',
    '[class.block]': 'tabs.contentBlock()',
    // !important: they win over contentPadding, whichever changes last
    '[style.padding]': 'size(tabs.contentPadding())',
    '[style.padding-inline]': "size(tabs.contentPaddingX(), ' !important')",
    '[style.padding-block]': "size(tabs.contentPaddingY(), ' !important')",
  },
})
export class NavTabComponent {
  // Not input.required(): m-nav-tabs reads it before the tabs of a @for get theirs
  readonly label = input('');
  // What [(value)] of m-nav-tabs gets. Empty: the label
  readonly value = input('');
  // Icon classes shown before the label, e.g. "mi mi-delivery"
  readonly icon = input('');
  // Number after the label, hidden at 0
  readonly badge = input<number | string>(0);
  readonly disabled = input(false, { transform: booleanAttribute });

  readonly id = `m-nav-tab-${nextId++}`;
  readonly key = computed(() => this.value() || this.label());
  protected readonly tabs = inject<NavTabsComponent>(forwardRef(() => NavTabsComponent));
  protected readonly selected: Signal<boolean> = computed(() => this.tabs.selected() === this);

  // 16 is "16px". Null, when not set, leaves the padding of the styles
  protected size(value: string | number | null, suffix = ''): string | null {
    if (value === null || value === '') return null;
    return (Number.isNaN(Number(value)) ? value : `${value}px`) + suffix;
  }
}

// Tabs, each one with its content. The first tab is selected unless [(value)] says another.
// Too many tabs for the width: the row scrolls, with a fade on the side of the hidden ones
@Component({
  selector: 'm-nav-tabs',
  template: `
    <div class="row">
      <div
        #list
        class="list"
        role="tablist"
        [class.hidden-left]="hiddenLeft()"
        [class.hidden-right]="hiddenRight()"
        [attr.aria-label]="ariaLabel() || null"
        (scroll)="measure()"
        (keydown)="onKeydown($event)"
      >
        @for (tab of tabs(); track tab) {
          <button
            type="button"
            role="tab"
            class="tab"
            [id]="tab.id + '-tab'"
            [class.selected]="tab === selected()"
            [disabled]="tab.disabled()"
            [tabindex]="tab === selected() ? 0 : -1"
            [attr.aria-selected]="tab === selected()"
            [attr.aria-controls]="tab.id"
            (click)="select(tab)"
          >
            @if (tab.icon()) {
              <i [class]="tab.icon()" aria-hidden="true"></i>
            }
            {{ tab.label() }}
            @if (tab.badge()) {
              <span class="badge">{{ tab.badge() }}</span>
            }
          </button>
        }
      </div>
    </div>
    <ng-content />
  `,
  styleUrls: ['../../shared/base.scss', './nav-tabs.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.fluid]': 'fluid()' },
})
export class NavTabsComponent {
  // [value] of the selected tab
  readonly value = model('');
  // The tabs share the whole width
  readonly fluid = input(false, { transform: booleanAttribute });
  readonly ariaLabel = input('');
  // Border around the contents
  readonly contentBlock = input(true, { transform: booleanAttribute });
  // Padding of the contents: 16, "16px", "1rem 2rem"... Not set: --m-nav-tabs-content-padding
  readonly contentPadding = input<string | number | null>(null);
  // Left and right only, and top and bottom only. They win over contentPadding
  readonly contentPaddingX = input<string | number | null>(null);
  readonly contentPaddingY = input<string | number | null>(null);

  readonly tabs = contentChildren(NavTabComponent);
  readonly selected: Signal<NavTabComponent | undefined> = computed(() => {
    const tabs = this.tabs();
    return tabs.find((tab) => tab.key() === this.value()) ?? tabs.find((tab) => !tab.disabled());
  });

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  // Some tabs are scrolled out, on each side
  protected readonly hiddenLeft = signal(false);
  protected readonly hiddenRight = signal(false);

  constructor() {
    let observer: ResizeObserver | undefined;
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
    afterRenderEffect(() => {
      const list = this.list().nativeElement;
      if (!observer && typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => this.measure());
        observer.observe(list);
      }
      this.tabs();
      this.showSelected();
      this.measure();
    });
  }

  protected select(tab: NavTabComponent) {
    this.value.set(tab.key());
  }

  // Arrows, Home and End move between the tabs, as in the native tab bars
  protected onKeydown(event: KeyboardEvent) {
    const tabs = this.tabs().filter((tab) => !tab.disabled());
    const index = tabs.indexOf(this.selected()!);
    const next = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (next === undefined || !tabs[next]) return;
    event.preventDefault();
    this.select(tabs[next]);
    this.list()
      .nativeElement.querySelector<HTMLElement>(`#${tabs[next].id}-tab`)
      ?.focus({ preventScroll: true });
  }

  protected measure() {
    const { scrollLeft, scrollWidth, clientWidth } = this.list().nativeElement;
    this.hiddenLeft.set(scrollLeft > 1);
    this.hiddenRight.set(scrollLeft + clientWidth < scrollWidth - 1);
  }

  // Scrolls the row only, not the page
  private showSelected() {
    const selected = this.selected();
    const list = this.list().nativeElement;
    const tab = selected && list.querySelector<HTMLElement>(`#${selected.id}-tab`);
    if (!tab) return;
    const start = tab.offsetLeft - list.offsetLeft;
    const margin = 40;
    if (start - margin < list.scrollLeft) list.scrollLeft = start - margin;
    else if (start + tab.offsetWidth + margin > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = start + tab.offsetWidth + margin - list.clientWidth;
    }
  }
}
