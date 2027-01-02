import { ChangeDetectionStrategy, Component, input, TemplateRef, viewChild } from '@angular/core';

// One widget of m-screen-display: its content is drawn by the display, in the row it was moved to.
// It stays the same one when it moves, with its state
@Component({
  selector: 'm-screen-display-widget',
  template: '<ng-template><ng-content /></ng-template>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScreenDisplayWidgetComponent {
  // Columns out of 12: 'col-3 col-md-6 col-sm-12'. md: when the display is narrower than 992px,
  // sm: than 640px, or than the [breakpoints] of the row. Without one of them, it is the one of the
  // larger size
  readonly cols = input('');
  // Name of the widget in the saved layout: unique, and always the same.
  // By default its place in the template, which changes when you add a widget before it
  readonly key = input('');
  // Shown in the dialog. Text or translation key
  readonly label = input('');

  readonly content = viewChild.required(TemplateRef);
}
