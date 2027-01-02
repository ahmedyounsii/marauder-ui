import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  ElementRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ButtonComponent } from '../button/button.component';
import { ScreenDisplayEditorComponent } from './screen-display-editor.component';
import { ScreenDisplayRowComponent } from './screen-display-row.component';
import {
  formatScreenDisplayCols,
  mergeScreenDisplayLayout,
  parseScreenDisplayCols,
  SCREEN_DISPLAY_BREAKPOINTS,
  type ScreenDisplayLayout,
  screenDisplaySize,
} from './screen-layouts';

// Widgets in rows of 12 columns. "Modify" opens a dialog, where the user drags them to another
// place or another row, and changes their width and the rows:
// <m-screen-display [(layout)]="layout">
//   <m-screen-display-row>
//     <m-screen-display-widget key="sales" label="Sales" cols="col-4 col-md-6 col-sm-12">
//       <m-bar-chart [config]="sales" />
//     </m-screen-display-widget>
//   </m-screen-display-row>
// </m-screen-display>
// [breakpoints] of a row: the widths where its widgets take their md and sm columns.
// Slot [displayHeader]: next to the button, e.g. the title of the page.
@Component({
  selector: 'm-screen-display',
  imports: [NgTemplateOutlet, UiTranslatePipe, ButtonComponent, ScreenDisplayEditorComponent],
  templateUrl: './screen-display.component.html',
  styleUrls: ['../../shared/base.scss', './screen-display.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScreenDisplayComponent {
  // What the user saved in the dialog, to keep and give back. Empty: the rows of the template
  readonly layout = model<ScreenDisplayLayout>([]);
  // The "Modify" button. Without it, the dialog opens with edit()
  readonly editable = input(true, { transform: booleanAttribute });

  private readonly templateRows = contentChildren(ScreenDisplayRowComponent);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly editing = signal(false);
  // Of the display. Measured for the rows with their own breakpoints, and when the dialog opens
  protected readonly width = signal(0);

  private readonly keyedRows = computed(() => {
    let place = 0;
    return this.templateRows().map((row, i) => ({
      key: row.key() || `row-${i + 1}`,
      breakpoints: { ...SCREEN_DISPLAY_BREAKPOINTS, ...row.breakpoints() },
      widgets: row.widgets().map((widget) => {
        place++;
        return { widget, key: widget.key() || `widget-${place}`, place };
      }),
    }));
  });
  protected readonly widgets = computed(() => this.keyedRows().flatMap(({ widgets }) => widgets));
  // By key of row
  protected readonly breakpoints = computed(
    () => new Map(this.keyedRows().map(({ key, breakpoints }) => [key, breakpoints])),
  );
  // With the default ones, the styles do it without measuring, from the HTML of the server
  private readonly isMeasured = computed(() =>
    [...this.breakpoints().values()].some(
      ({ md, sm }) => md !== SCREEN_DISPLAY_BREAKPOINTS.md || sm !== SCREEN_DISPLAY_BREAKPOINTS.sm,
    ),
  );

  protected readonly templateLayout = computed<ScreenDisplayLayout>(() =>
    this.keyedRows()
      .map(({ key, widgets }) => ({
        key,
        widgets: widgets.map(({ key, widget }) => ({
          key,
          cols: formatScreenDisplayCols(parseScreenDisplayCols(widget.cols())),
        })),
      }))
      .filter(({ widgets }) => widgets.length),
  );
  protected readonly shownLayout = computed(() =>
    mergeScreenDisplayLayout(this.templateLayout(), this.layout()),
  );

  protected readonly rows = computed(() => {
    const widgets = new Map(this.widgets().map(({ key, widget }) => [key, widget]));
    const width = this.isMeasured() ? this.width() : 0;
    return this.shownLayout().map((row) => {
      const size = width && screenDisplaySize(width, this.breakpoints().get(row.key ?? ''));
      return row.widgets.map(({ key, cols }) => {
        const given = parseScreenDisplayCols(cols);
        const count = size && given[size];
        return {
          key,
          // Once measured, the same for the three sizes of the styles
          cols: count ? { lg: count, md: count, sm: count } : given,
          content: widgets.get(key)!.content(),
        };
      });
    });
  });

  // Names in the dialog: the label, or the place in the template
  protected readonly labels = computed(
    () => new Map(this.widgets().map(({ key, widget, place }) => [key, widget.label() || place])),
  );

  // Element of a widget on the page, that the dialog copies
  protected readonly widgetElement = (key: string): HTMLElement | undefined =>
    [...this.host.querySelectorAll<HTMLElement>(':scope > .row > .widget')].find(
      (element) => element.dataset['key'] === key,
    );

  constructor() {
    afterRenderEffect((onCleanup) => {
      if (!this.isMeasured()) return;
      // Now, for the first picture of the page to be right
      this.width.set(this.host.clientWidth);
      const observer = new ResizeObserver(([{ contentRect }]) => this.width.set(contentRect.width));
      observer.observe(this.host);
      onCleanup(() => observer.disconnect());
    });
  }

  // Opens the dialog
  edit() {
    if (!this.widgets().length) return;
    this.width.set(this.host.clientWidth);
    this.editing.set(true);
  }

  protected save(layout: ScreenDisplayLayout) {
    this.layout.set(layout);
  }
}
