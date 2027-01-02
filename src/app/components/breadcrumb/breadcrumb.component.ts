import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';

export interface BreadcrumbItem {
  // Translation key or plain text
  label: string;
  // Link of the page. Without one, the item is plain text (the current page, or a step with no page)
  href?: string;
  // Icon classes shown before the label, e.g. 'mi mi-home-1'
  icon?: string;
  // Only the icon is shown, the label is read by screen readers
  iconOnly?: boolean;
  // Anything the app needs back in (itemClick), e.g. a route
  data?: unknown;
}

export interface BreadcrumbClick {
  item: BreadcrumbItem;
  event: MouseEvent;
}

// Where the page sits: Home › Shop › Shoes. The last item is the current page.
// Links are plain <a href>: for the Angular router, call event.preventDefault() in (itemClick)
// and navigate. With [max], the middle items fold behind a "…" button.
@Component({
  selector: 'm-breadcrumb',
  imports: [NgTemplateOutlet, UiTranslatePipe],
  template: `
    <nav [attr.aria-label]="ariaLabel() || ('breadcrumb.label' | mTranslate)">
      <ol>
        @for (entry of shown(); track $index; let last = $last) {
          <li>
            @if (entry === 'more') {
              <button
                type="button"
                class="more"
                [attr.aria-label]="'breadcrumb.more' | mTranslate"
                (click)="expand()"
              >
                …
              </button>
            } @else if (entry.href && !last) {
              <a class="item" [href]="entry.href" (click)="itemClick.emit({ item: entry, event: $event })">
                <ng-container *ngTemplateOutlet="content; context: { $implicit: entry }" />
              </a>
            } @else {
              <span class="item" [class.current]="last" [attr.aria-current]="last ? 'page' : null">
                <ng-container *ngTemplateOutlet="content; context: { $implicit: entry }" />
              </span>
            }
            @if (!last) {
              <i class="separator" [class]="separator()" aria-hidden="true"></i>
            }
          </li>
        }
      </ol>
    </nav>

    <ng-template #content let-item>
      @if (item.icon) {
        <i [class]="item.icon" aria-hidden="true"></i>
      }
      @if (item.iconOnly) {
        <span class="visually-hidden">{{ item.label | mTranslate }}</span>
      } @else {
        <span class="label">{{ item.label | mTranslate }}</span>
      }
    </ng-template>
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-breadcrumb overrides them */
    :where(:host) {
      --m-breadcrumb-gap: 8px;
      --m-breadcrumb-font-size: 14px;
      --m-breadcrumb-color: var(--m-surface-600);
      --m-breadcrumb-hover-color: var(--m-surface-800);
      --m-breadcrumb-current-color: var(--m-surface-800);
      --m-breadcrumb-current-font-weight: 600;
      --m-breadcrumb-separator-size: 10px;
      --m-breadcrumb-separator-color: var(--m-surface-400);
      --m-breadcrumb-focus-color: var(--m-primary-color);
      --m-breadcrumb-max-label-width: 16rem;
    }

    :host {
      display: block;
      font-size: var(--m-breadcrumb-font-size);
    }

    ol {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--m-breadcrumb-gap);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: inline-flex;
      align-items: center;
      gap: var(--m-breadcrumb-gap);
      min-width: 0;
    }

    .item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--m-breadcrumb-color);
      text-decoration: none;
    }

    a.item:hover {
      color: var(--m-breadcrumb-hover-color);
      text-decoration: underline;
    }

    a.item:focus-visible,
    .more:focus-visible {
      outline: 2px solid var(--m-breadcrumb-focus-color);
      outline-offset: 2px;
    }

    .current {
      color: var(--m-breadcrumb-current-color);
      font-weight: var(--m-breadcrumb-current-font-weight);
    }

    .label {
      max-width: var(--m-breadcrumb-max-label-width);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .separator {
      font-size: var(--m-breadcrumb-separator-size);
      color: var(--m-breadcrumb-separator-color);
    }

    /* The chevron points the reading direction */
    :host-context([dir='rtl']) .separator {
      transform: scaleX(-1);
    }

    .more {
      padding: 0 4px;
      border: none;
      background: none;
      color: var(--m-breadcrumb-color);
      font: inherit;
      cursor: pointer;
    }

    .more:hover {
      color: var(--m-breadcrumb-hover-color);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbComponent {
  readonly items = input<BreadcrumbItem[]>([]);
  // Most items shown; the ones in the middle fold behind "…". 0: all
  readonly max = input(0, { transform: numberAttribute });
  readonly separator = input('mi mi-chevron-right');
  // "Breadcrumb" in the current language by default
  readonly ariaLabel = input('');
  // A link was clicked: event.preventDefault() to navigate with the router instead
  readonly itemClick = output<BreadcrumbClick>();

  protected readonly expanded = signal(false);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  // "…" goes away: the focus moves to the first page it was hiding
  protected expand() {
    this.expanded.set(true);
    afterNextRender(
      () => this.host.nativeElement.querySelectorAll<HTMLElement>('li .item')[1]?.focus(),
      { injector: this.injector },
    );
  }

  // The first item, "…", then the last ones
  protected readonly shown = computed((): (BreadcrumbItem | 'more')[] => {
    const items = this.items();
    const max = this.max();
    if (!max || this.expanded() || items.length <= max || max < 2) return items;
    return [items[0], 'more', ...items.slice(items.length - (max - 1))];
  });
}
