import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type DividerOrientation = 'horizontal' | 'vertical';

// Line between two contents: across the page, or between the items of a flex row (vertical).
// The space around it is up to the page (margin or gap).
@Component({
  selector: 'm-divider',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'separator',
    '[attr.aria-orientation]': 'orientation()',
    '[class.vertical]': "orientation() === 'vertical'",
    '[class.sized]': '!!width()',
    '[style.--m-divider-color]': 'color() || null',
    '[style.--m-divider-size]': 'size() || null',
    '[style.--m-divider-width]': 'width() || null',
  },
  template: '',
  styleUrl: '../../shared/base.scss',
  styles: `
    /* Defaults of the variables. :where() keeps them weak: any rule on m-divider overrides them */
    :where(:host) {
      --m-divider-color: var(--m-surface-200);
      --m-divider-size: 1px;
      --m-divider-width: 100%;
    }
    /* As high as the row */
    :where(:host(.vertical)) {
      --m-divider-width: auto;
    }

    /* A border, not a background: it stays visible in high contrast mode */
    :host {
      display: block;
      box-sizing: border-box;
      width: var(--m-divider-width);
      border-top: var(--m-divider-size) solid var(--m-divider-color);
    }

    :host(.vertical) {
      align-self: stretch;
      width: 0;
      height: var(--m-divider-width);
      border-top: 0;
      border-left: var(--m-divider-size) solid var(--m-divider-color);
    }

    :host(.vertical.sized) {
      align-self: center;
    }
  `,
})
export class DividerComponent {
  readonly orientation = input<DividerOrientation>('horizontal');
  // Any CSS color, surface 200 by default
  readonly color = input<string>();
  // Thickness of the line, 1px by default
  readonly size = input<string>();
  // Length of the line, the whole space by default (the height of the row when vertical)
  readonly width = input<string>();
}
