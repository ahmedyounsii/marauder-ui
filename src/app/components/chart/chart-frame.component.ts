import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import type { ChartConfig, ChartLegendItem, ChartTable, ChartTooltip } from './charts';

// Around the svg of a chart: its title, tooltip, legend and table. Not used by itself
@Component({
  selector: 'm-chart-frame',
  imports: [UiTranslatePipe],
  template: `
    <figure>
      @if (config().title) {
        <figcaption>{{ config().title | mTranslate }}</figcaption>
      }
      @if (empty()) {
        <p class="empty" [style.min-height.px]="height()">
          {{ config().emptyText || 'chart.empty' | mTranslate }}
        </p>
      } @else {
        <div
          class="plot"
          [class.square]="square()"
          [style.max-width.px]="square() ? height() : null"
        >
          <ng-content />
          @if (tooltip(); as tip) {
            <div
              class="tooltip"
              aria-hidden="true"
              [style.left.%]="tip.x > 50 ? null : tip.x"
              [style.right.%]="tip.x > 50 ? 100 - tip.x : null"
              [style.top.%]="tip.y"
            >
              <div class="tooltip-title">{{ tip.title }}</div>
              @for (row of tip.rows; track $index) {
                <div class="tooltip-row">
                  <span class="key line" [style.background]="row.color"></span>
                  <strong>{{ row.value }}</strong>
                  <span>{{ row.name }}</span>
                </div>
              }
            </div>
          }
        </div>
        @if (legend().length) {
          <ul class="legend" role="list" aria-hidden="true">
            @for (item of legend(); track $index) {
              <li>
                <span class="key" [class.line]="lines()" [style.background]="item.color"></span>
                <span>{{ item.name }}</span>
                @if (item.value) {
                  <strong>{{ item.value }}</strong>
                }
              </li>
            }
          </ul>
        }
        <div
          [class]="config().table ? 'table' : 'visually-hidden'"
          [attr.tabindex]="config().table ? 0 : null"
          [attr.role]="config().table ? 'group' : null"
          [attr.aria-label]="config().table ? name() : null"
        >
          <table [attr.aria-label]="name()">
            <thead>
              <tr>
                @for (column of table().columns; track $index) {
                  <th scope="col">{{ column }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of table().rows; track $index) {
                <tr>
                  @for (cell of row; track $index) {
                    @if ($first) {
                      <th scope="row">{{ cell }}</th>
                    } @else {
                      <td>{{ cell }}</td>
                    }
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </figure>
    <span class="visually-hidden" role="status">{{ status() }}</span>
  `,
  styleUrls: ['../../shared/base.scss', './chart-frame.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartFrameComponent {
  readonly config = input.required<ChartConfig>();
  readonly name = input.required<string>();
  readonly height = input.required<number>();
  readonly table = input.required<ChartTable>();
  readonly legend = input<readonly ChartLegendItem[]>([]);
  readonly tooltip = input<ChartTooltip | null>(null);
  readonly status = input('');
  readonly empty = input(false, { transform: booleanAttribute });
  // The legend shows lines instead of squares
  readonly lines = input(false, { transform: booleanAttribute });
  // As wide as it is high, in the middle
  readonly square = input(false, { transform: booleanAttribute });
}
