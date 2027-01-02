import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { focusByArrow } from '../../shared/a11y/keyboard';
import { IconComponent, type IconSeverity } from '../icon/icon.component';

let nextId = 0;

// Section of an accordion: a title that shows or hides the content below it.
// [accordionExtra] places something at the end of the title, e.g. a tag. It is part of the
// button: no link or button in it.
@Component({
  selector: 'm-accordion-item',
  imports: [IconComponent],
  template: `
    <div role="heading" [attr.aria-level]="accordion?.headingLevel() ?? 3">
      <button
        type="button"
        class="header"
        [id]="id + '-header'"
        [disabled]="disabled()"
        [attr.aria-expanded]="isOpen()"
        [attr.aria-controls]="id"
        (click)="toggle()"
      >
        @if (icon()) {
          <m-icon size="sm" [icon]="icon()" [severity]="iconColor()" />
        }
        <span class="title">{{ title() }}</span>
        <ng-content select="[accordionExtra]" />
        <i class="chevron mi mi-chevron-down" aria-hidden="true"></i>
      </button>
    </div>
    <div class="panel" role="region" [id]="id" [attr.aria-labelledby]="id + '-header'">
      <div class="clip">
        <div class="content"><ng-content /></div>
      </div>
    </div>
  `,
  styleUrls: ['../../shared/base.scss', './accordion-item.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.open]': 'isOpen()' },
})
export class AccordionItemComponent {
  readonly title = input.required<string>();
  // Icon classes shown before the title, e.g. "mi mi-delivery"
  readonly icon = input('');
  readonly iconColor = input<IconSeverity>('primary');
  // Open or not: also [(open)]
  readonly open = input(false, { transform: booleanAttribute });
  readonly openChange = output<boolean>();
  readonly disabled = input(false, { transform: booleanAttribute });

  // Follows [open], then the clicks
  protected readonly isOpen = linkedSignal(() => this.open());
  protected readonly id = `m-accordion-${nextId++}`;
  protected readonly accordion = inject<AccordionComponent>(
    forwardRef(() => AccordionComponent),
    { optional: true },
  );

  constructor() {
    this.accordion?.items.add(this);
    inject(DestroyRef).onDestroy(() => this.accordion?.items.delete(this));
  }

  toggle() {
    this.setOpen(!this.isOpen());
    if (this.isOpen()) this.accordion?.closeOthers(this);
  }

  setOpen(open: boolean) {
    if (open === this.isOpen()) return;
    this.isOpen.set(open);
    this.openChange.emit(open);
  }
}

// List of sections to open and close. Opening one closes the others, unless [multiple]
// Holds m-accordion-item. Keyboard: Tab reaches each header, Enter or Space opens it, the up and
// down arrows go to the previous / next header, Home and End to the first and last one.
@Component({
  selector: 'm-accordion',
  template: '<ng-content />',
  host: { '(keydown)': 'onKeydown($event)' },
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-accordion overrides them */
    :where(:host) {
      --m-accordion-border: var(--m-global-border);
      --m-accordion-radius: var(--m-card-radius);
      --m-accordion-background: var(--m-surface-0);

      --m-accordion-header-height: 48px;
      --m-accordion-header-padding: 12px 16px;
      --m-accordion-header-gap: 12px;
      --m-accordion-header-font-size: 14px;
      --m-accordion-header-font-weight: 600;
      --m-accordion-header-color: var(--m-surface-700);
      --m-accordion-header-background: transparent;
      --m-accordion-header-hover-background: var(--m-surface-100);
      --m-accordion-header-open-background: var(--m-surface-100);
      --m-accordion-header-open-border-color: var(--m-surface-200);
      --m-accordion-focus-color: var(--m-primary-color);
      --m-accordion-chevron-size: 14px;
      --m-accordion-chevron-color: var(--m-surface-500);

      --m-accordion-content-padding: 16px;
      --m-accordion-content-font-size: 14px;
      --m-accordion-content-color: var(--m-surface-600);
    }

    :host {
      display: block;
      border: var(--m-accordion-border);
      border-radius: var(--m-accordion-radius);
      background: var(--m-accordion-background);
      overflow: hidden;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordionComponent {
  // Several sections can stay open
  readonly multiple = input(false, { transform: booleanAttribute });
  // Level of the titles in the page, for screen readers (3: like an <h3>)
  readonly headingLevel = input(3);

  readonly items = new Set<AccordionItemComponent>();
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  // Headers of this accordion only, not of one nested in a panel
  protected onKeydown(event: KeyboardEvent) {
    const target = event.target as HTMLElement;
    if (!target.classList.contains('header')) return;
    const headers = [
      ...this.host.nativeElement.querySelectorAll<HTMLElement>(
        ':scope > m-accordion-item > [role="heading"] > button.header:not(:disabled)',
      ),
    ];
    focusByArrow(event, headers, 'vertical');
  }

  closeOthers(opened: AccordionItemComponent) {
    if (this.multiple()) return;
    for (const item of this.items) if (item !== opened) item.setOpen(false);
  }
}
