import { ChangeDetectionStrategy, Component, contentChildren, input } from '@angular/core';
import { ScreenDisplayWidgetComponent } from './screen-display-widget.component';
import type { ScreenDisplayBreakpoints } from './screen-layouts';

// One row of m-screen-display, before the user changes it. Its widgets take 12 columns in all:
// the ones that don't fit go to the next line
@Component({
  selector: 'm-screen-display-row',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScreenDisplayRowComponent {
  // Widths of the display, in px, where the columns of its widgets change: { md: 992, sm: 640 } by
  // default. Narrower than sm: col-sm-*, than md: col-md-*. From md: col-*
  readonly breakpoints = input<Partial<ScreenDisplayBreakpoints>>({});
  // Finds its breakpoints from the saved layout: unique, and always the same.
  // By default its place in the template, which changes when you add a row before it
  readonly key = input('');

  readonly widgets = contentChildren(ScreenDisplayWidgetComponent);
}
