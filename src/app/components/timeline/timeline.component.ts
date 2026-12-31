import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  contentChild,
  input,
  TemplateRef,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { IconComponent, type IconSeverity } from '../icon/icon.component';

export type TimelineOrientation = 'vertical' | 'horizontal';

export type TimelineAlign = 'start' | 'end' | 'alternate';

export interface TimelineItem<T = unknown> {
  // Text or translation key
  title: string;
  // Under the title: text or translation key
  description?: string;
  // On the other side of the line, already formatted, e.g. "15 Oct, 10:30"
  date?: string;
  // Icon classes, e.g. "mi mi-cart-1": an m-icon on the line instead of the dot
  icon?: string;
  // Color of the dot or the icon: a severity ("primary" by default), or any CSS color, that wins over it
  severity?: IconSeverity;
  color?: string;
  // Anything the app needs back in the templates
  data?: T;
}

export interface TimelineContext<T = unknown> {
  $implicit: TimelineItem<T>;
  index: number;
}

// Events in order along a line: the history of an order, the activity of an account.
// <m-timeline [items]="items" />
// [align]: side of the contents, the dates being on the other one. "start" follows the dates
// ("end" is the opposite), "alternate" changes side at each item.
// Custom parts: <ng-template #item let-item let-index="index">, #opposite (instead of the date)
// and #marker (instead of the dot, as big as --m-timeline-marker-size).
@Component({
  selector: 'm-timeline',
  imports: [NgTemplateOutlet, UiTranslatePipe, IconComponent],
  templateUrl: './timeline.component.html',
  styleUrls: ['../../shared/base.scss', './timeline.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "orientation() + ' ' + align()" },
})
export class TimelineComponent<T = unknown> {
  readonly items = input<readonly TimelineItem<T>[]>([]);
  readonly orientation = input<TimelineOrientation>('vertical');
  readonly align = input<TimelineAlign>('start');
  // Names the list for screen readers, e.g. "History of the order"
  readonly ariaLabel = input('');

  protected readonly itemTpl = contentChild<TemplateRef<TimelineContext<T>>>('item');
  protected readonly oppositeTpl = contentChild<TemplateRef<TimelineContext<T>>>('opposite');
  protected readonly markerTpl = contentChild<TemplateRef<TimelineContext<T>>>('marker');
}
