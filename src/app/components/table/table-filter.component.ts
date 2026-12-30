import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ButtonComponent } from '../button/button.component';
import { CheckboxComponent } from '../checkbox/checkbox.component';
import { DatepickerComponent, type DatepickerValue } from '../datepicker/datepicker.component';
import { InputNumberComponent } from '../input-number/input-number.component';
import { InputComponent } from '../input/input.component';
import { RadioComponent } from '../radio/radio.component';
import { isFilterEmpty, type TableFilter } from './table-query';
import type { TableColumnType } from './table.component';

let nextId = 0;

// Fields to filter a column of m-table, which shows them in a popover
@Component({
  selector: 'm-table-filter',
  imports: [
    FormsModule,
    UiTranslatePipe,
    ButtonComponent,
    CheckboxComponent,
    DatepickerComponent,
    InputComponent,
    InputNumberComponent,
    RadioComponent,
  ],
  template: `
    @switch (type()) {
      @case ('number')
      @case ('currency') {
        @for (bound of ['min', 'max']; track bound) {
          <label [for]="id + bound">{{ 'table.' + bound | mTranslate }}</label>
          <m-input-number
            fluid
            [inputId]="id + bound"
            [ngModel]="part(bound)"
            (ngModelChange)="setPart(bound, $event)"
          />
        }
      }
      @case ('date') {
        @for (bound of ['from', 'to']; track bound) {
          <label [for]="id + bound">{{ 'table.' + bound | mTranslate }}</label>
          <m-datepicker
            fluid
            dataType="string"
            [locale]="locale()"
            [inputId]="id + bound"
            [value]="$any(part(bound))"
            (valueChange)="setPart(bound, $event)"
          />
        }
      }
      @case ('boolean') {
        <div class="options" role="radiogroup" [attr.aria-label]="label()">
          @for (choice of choices; track choice.label) {
            <label class="option">
              <m-radio
                [name]="id"
                [checked]="(value() ?? null) === choice.value"
                (checkedChange)="valueChange.emit(choice.value)"
              />
              {{ choice.label | mTranslate }}
            </label>
          }
        </div>
      }
      @case ('tag') {
        <div class="options" role="group" [attr.aria-label]="label()">
          @for (option of options(); track option.value) {
            <label class="option">
              <m-checkbox
                [checked]="picked().includes(option.value)"
                (checkedChange)="toggle(option.value)"
              />
              {{ option.label | mTranslate }}
            </label>
          }
        </div>
      }
      @default {
        <label [for]="id">{{ 'table.contains' | mTranslate }}</label>
        <m-input
          fluid
          [inputId]="id"
          [value]="$any(value() ?? '')"
          (valueChange)="valueChange.emit($event)"
        />
      }
    }
    <m-button
      severity="secondary"
      variant="outlined"
      size="xs"
      block
      [disabled]="empty()"
      (click)="valueChange.emit(null)"
      >{{ 'table.clearFilter' | mTranslate }}</m-button
    >
  `,
  styleUrl: '../../shared/base.scss',
  styles: `
    :host {
      display: grid;
      // The fields don't get wider than the panel
      grid-template-columns: minmax(0, 1fr);
      gap: 6px;
      width: 220px;
      font-size: 13px;
    }

    m-button {
      margin-top: 6px;
    }

    .options {
      display: grid;
      gap: 8px;
      max-height: 240px;
      overflow: auto;
      // Room for the focus rings
      padding: 3px;
    }

    .option {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableFilterComponent {
  readonly type = input<TableColumnType>('text');
  // Name of the column
  readonly label = input('');
  // Values of a 'tag' column
  readonly options = input<readonly { value: string; label: string }[]>([]);
  readonly locale = input('');
  readonly value = input<TableFilter | null>(null);
  // Null: no filter
  readonly valueChange = output<TableFilter | null>();

  protected readonly id = `m-table-filter-${nextId++}`;
  protected readonly choices = [
    { value: null, label: 'table.all' },
    { value: true, label: 'common.yes' },
    { value: false, label: 'common.no' },
  ];
  protected readonly empty = computed(() => isFilterEmpty(this.value()));
  protected readonly picked = computed(() => (this.value() ?? []) as readonly string[]);

  protected part(name: string): string | number | null {
    return (this.value() as Record<string, string | number | null> | null)?.[name] ?? null;
  }

  protected setPart(name: string, value: number | DatepickerValue) {
    this.valueChange.emit({ ...(this.value() as object | null), [name]: value } as TableFilter);
  }

  protected toggle(value: string) {
    const picked = this.picked();
    this.valueChange.emit(
      picked.includes(value) ? picked.filter((other) => other !== value) : [...picked, value],
    );
  }
}
