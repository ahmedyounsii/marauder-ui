import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  numberAttribute,
  signal,
  TemplateRef,
  untracked,
  ViewContainerRef,
} from '@angular/core';

export type TooltipPosition = 'top' | 'right' | 'bottom' | 'left';

// Space kept with the edges of the window
const EDGE = 8;
// Time to go from the element to its tooltip without losing it
const HIDE_DELAY = 100;

const OPPOSITE: Record<TooltipPosition, TooltipPosition> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

let nextId = 0;

// The bubble, made by [mTooltip]. Not used by itself, but m-tooltip is the tag to style
@Component({
  selector: 'm-tooltip',
  imports: [NgTemplateOutlet],
  template: `
    @if (template(); as template) {
      <ng-container [ngTemplateOutlet]="template" />
    } @else {
      {{ content() }}
    }
  `,
  styleUrls: ['../../shared/base.scss', './tooltip.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'tooltip',
    // Top layer: over the dialogs, and never cut by a parent
    popover: 'manual',
    '[id]': 'id',
    '[class]': 'side()',
  },
})
export class TooltipComponent {
  readonly content = input<string | TemplateRef<unknown>>('');
  readonly id = `m-tooltip-${nextId++}`;
  readonly side = signal<TooltipPosition>('top');
  protected readonly template = computed(() => {
    const content = this.content();
    return content instanceof TemplateRef ? content : null;
  });
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // Beside the target, on the other side when there is no room, and inside the window
  show(target: HTMLElement, position: TooltipPosition) {
    const element = this.element;
    element.showPopover?.();
    const view = element.ownerDocument.documentElement;
    const box = target.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = element;
    const offset =
      parseFloat(getComputedStyle(element).getPropertyValue('--m-tooltip-offset')) || 0;
    const room = {
      top: box.top - height - offset,
      bottom: view.clientHeight - box.bottom - height - offset,
      left: box.left - width - offset,
      right: view.clientWidth - box.right - width - offset,
    };
    const flip = room[position] < EDGE && room[OPPOSITE[position]] > room[position];
    const side = flip ? OPPOSITE[position] : position;
    const vertical = side === 'top' || side === 'bottom';

    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;
    const clamp = (value: number, size: number, max: number) =>
      Math.max(EDGE, Math.min(value, max - size - EDGE));
    const left = vertical
      ? clamp(centerX - width / 2, width, view.clientWidth)
      : side === 'left'
        ? box.left - width - offset
        : box.right + offset;
    const top = vertical
      ? side === 'top'
        ? box.top - height - offset
        : box.bottom + offset
      : clamp(centerY - height / 2, height, view.clientHeight);

    this.side.set(side);
    element.style.left = `${Math.round(left)}px`;
    element.style.top = `${Math.round(top)}px`;
    // The arrow still points at the target when the bubble is pushed by an edge
    const arrow = vertical ? centerX - left : centerY - top;
    element.style.setProperty('--m-_arrow', `${Math.round(arrow)}px`);
  }
}

// Short help shown when the mouse is over an element, or when the keyboard focuses it:
// <m-button icon="mi mi-edit-1" iconOnly mTooltip="Edit" />
// Also with a template, for more than text: [mTooltip]="help"
@Directive({
  selector: '[mTooltip]',
  host: {
    '(pointerenter)': "$event.pointerType !== 'touch' && show()",
    '(pointerleave)': 'hide(true)',
    '(focusin)': 'onFocus($event)',
    '(focusout)': 'hide()',
    '(click)': 'hide()',
  },
})
export class TooltipDirective {
  readonly mTooltip = input<string | TemplateRef<unknown> | null | undefined>('');
  // The other side is used when there is no room
  readonly tooltipPosition = input<TooltipPosition>('top');
  // Before it shows, in milliseconds. None with the keyboard
  readonly tooltipDelay = input(300, { transform: numberAttribute });
  readonly tooltipDisabled = input(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly container = inject(ViewContainerRef);

  private tooltip: ComponentRef<TooltipComponent> | null = null;
  // Element that has the focus: the button inside an m-button
  private described: Element | null = null;
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.hide());
    // Text changed while it is shown
    effect(() => {
      const content = this.mTooltip();
      const disabled = this.tooltipDisabled();
      untracked(() => {
        if (!this.tooltip) return;
        if (!content || disabled) this.hide();
        else this.draw(content);
      });
    });
  }

  show(delay = this.tooltipDelay()) {
    clearTimeout(this.timer);
    if (this.tooltip) return;
    this.timer = setTimeout(() => this.open(), delay);
  }

  hide(delayed = false) {
    clearTimeout(this.timer);
    if (delayed && this.tooltip) {
      this.timer = setTimeout(() => this.close(), HIDE_DELAY);
    } else {
      this.close();
    }
  }

  // With the keyboard only: a click gives the focus too
  protected onFocus(event: FocusEvent) {
    if ((event.target as Element).matches(':focus-visible')) this.show(0);
  }

  private open() {
    const content = this.mTooltip();
    if (!content || this.tooltipDisabled() || !this.host.isConnected) return;
    this.tooltip = this.container.createComponent(TooltipComponent);
    const element: HTMLElement = this.tooltip.location.nativeElement;
    this.document.body.append(element);
    // The pointer can go over the tooltip, e.g. to read it with a zoom
    element.addEventListener('pointerenter', () => clearTimeout(this.timer));
    element.addEventListener('pointerleave', () => this.hide(true));
    this.draw(content);

    const focusable = 'button, a[href], input, select, textarea, [tabindex]';
    this.described = this.host.matches(focusable)
      ? this.host
      : (this.host.querySelector(focusable) ?? this.host);
    this.described.setAttribute('aria-describedby', this.tooltip.instance.id);
    this.document.addEventListener('keydown', this.onKeydown, true);
    this.document.addEventListener('scroll', this.onScroll, { capture: true, passive: true });
  }

  private draw(content: string | TemplateRef<unknown>) {
    const tooltip = this.tooltip!;
    tooltip.setInput('content', content);
    // Now: its size is needed to place it
    tooltip.changeDetectorRef.detectChanges();
    tooltip.instance.show(this.host, this.tooltipPosition());
    tooltip.changeDetectorRef.detectChanges();
  }

  private close() {
    if (!this.tooltip) return;
    this.document.removeEventListener('keydown', this.onKeydown, true);
    this.document.removeEventListener('scroll', this.onScroll, true);
    this.described?.removeAttribute('aria-describedby');
    this.tooltip.destroy();
    this.tooltip = null;
  }

  private readonly onScroll = () => this.hide();

  private readonly onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') this.hide();
  };
}
