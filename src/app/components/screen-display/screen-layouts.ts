// Places and widths of the widgets of m-screen-display, and the functions that read them

// Width of the display, not of the screen: sm and md under the breakpoints of the row, lg from md
export type ScreenDisplaySize = 'lg' | 'md' | 'sm';

// Columns taken at each size, from 1 to 12
export type ScreenDisplayCols = Record<ScreenDisplaySize, number>;

export interface ScreenDisplayItem {
  // The [key] of the widget
  key: string;
  // As in the template: 'col-3 col-md-6 col-sm-12'
  cols: string;
}

export interface ScreenDisplayLayoutRow {
  // The [key] of the row of the template whose breakpoints it has. The default ones without it
  key?: string;
  // In order
  widgets: readonly ScreenDisplayItem[];
}

// Only texts: it can be saved as JSON
export type ScreenDisplayLayout = readonly ScreenDisplayLayoutRow[];

// In px. Narrower than sm: small, than md: medium. From md: large
export interface ScreenDisplayBreakpoints {
  md: number;
  sm: number;
}

export const SCREEN_DISPLAY_COLUMNS = 12;

// The same widths are in screen-display.component.scss
export const SCREEN_DISPLAY_BREAKPOINTS: ScreenDisplayBreakpoints = { md: 992, sm: 640 };

export function screenDisplaySize(
  width: number,
  { md, sm } = SCREEN_DISPLAY_BREAKPOINTS,
): ScreenDisplaySize {
  return width < sm ? 'sm' : width < md ? 'md' : 'lg';
}

// 'col-3 col-md-6 col-sm-12' to { lg: 3, md: 6, sm: 12 }. A size that is not given takes the one
// of the larger size, and the whole row without any
export function parseScreenDisplayCols(text: string): ScreenDisplayCols {
  const given: Partial<ScreenDisplayCols> = {};
  for (const name of text.split(/\s+/)) {
    const [, size = 'lg', count] = /^col-(?:(md|sm)-)?(\d+)$/.exec(name) ?? [];
    if (count) {
      given[size as ScreenDisplaySize] = Math.min(SCREEN_DISPLAY_COLUMNS, Math.max(1, +count));
    }
  }
  const lg = given.lg ?? SCREEN_DISPLAY_COLUMNS;
  const md = given.md ?? lg;
  return { lg, md, sm: given.sm ?? md };
}

export function formatScreenDisplayCols({ lg, md, sm }: ScreenDisplayCols): string {
  return `col-${lg} col-md-${md} col-sm-${sm}`;
}

// The saved layout, with the widgets that are in the template: the ones it doesn't know yet come in
// new rows at the end, and the ones that no longer exist are left out
export function mergeScreenDisplayLayout(
  template: ScreenDisplayLayout,
  saved: ScreenDisplayLayout,
): ScreenDisplayLayout {
  const waiting = new Set(template.flatMap(({ widgets }) => widgets.map(({ key }) => key)));
  const keep = (rows: ScreenDisplayLayout, isKept: (key: string) => boolean) =>
    rows.map((row) => ({ ...row, widgets: row.widgets.filter(({ key }) => isKept(key)) }));
  // delete() is false for an unknown widget, and for one that is already placed
  const placed = keep(saved, (key) => waiting.delete(key));
  const added = keep(template, (key) => waiting.has(key));
  return [...placed, ...added].filter(({ widgets }) => widgets.length);
}
