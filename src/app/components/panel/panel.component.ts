import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  input,
  linkedSignal,
  output,
  TemplateRef,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ButtonComponent } from '../button/button.component';
import { IconComponent, type IconSeverity } from '../icon/icon.component';

// Context of a custom header: let-collapsed, let-toggle="toggle"
export type PanelHeaderContext = { $implicit: boolean; toggle: () => void };

let nextId = 0;

// Box with a header (icon, label, description) above its content. [collapsible]: a click on the
// header hides or shows the content, also with [(collapsed)].
// Custom header: <ng-template #header>...</ng-template>, in place of the icon, label and
// description. It can hold buttons; when collapsible, a chevron button is added after it.
@Component({
  selector: 'm-panel',
  imports: [NgTemplateOutlet, UiTranslatePipe, ButtonComponent, IconComponent],
  template: `
    @if (headerTpl(); as template) {
      <div class="header">
        <div class="custom">
          <ng-container
            [ngTemplateOutlet]="template"
            [ngTemplateOutletContext]="{ $implicit: isCollapsed(), toggle: toggle }"
          />
        </div>
        @if (collapsible()) {
          <m-button
            class="chevron"
            severity="secondary"
            variant="text"
            size="xs"
            iconOnly
            icon="mi mi-chevron-down"
            [ariaLabel]="(isCollapsed() ? 'common.expand' : 'common.collapse') | mTranslate"
            (click)="toggle()"
          />
        }
      </div>
    } @else if (label() || desc() || icon()) {
      <div role="heading" [attr.aria-level]="headingLevel()">
        @if (collapsible()) {
          <button
            type="button"
            class="header toggle"
            [attr.aria-expanded]="!isCollapsed()"
            [attr.aria-controls]="id"
            (click)="toggle()"
          >
            <ng-container [ngTemplateOutlet]="heading" />
            <i class="chevron mi mi-chevron-down" aria-hidden="true"></i>
          </button>
        } @else {
          <div class="header"><ng-container [ngTemplateOutlet]="heading" /></div>
        }
      </div>
    }

    <div class="body" [id]="id">
      <div class="clip">
        <div class="content"><ng-content /></div>
      </div>
    </div>

    <ng-template #heading>
      @if (icon()) {
        <m-icon size="sm" [icon]="icon()" [severity]="iconColor()" />
      }
      <span class="texts">
        @if (label()) {
          <span class="label">{{ label() }}</span>
        }
        @if (desc()) {
          <span class="desc">{{ desc() }}</span>
        }
      </span>
    </ng-template>
  `,
  styleUrls: ['../../shared/base.scss', './panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.collapsible]': 'collapsible()',
    '[class.collapsed]': 'isCollapsed()',
  },
})
export class PanelComponent {
  readonly label = input('');
  readonly desc = input('');
  // Icon classes, e.g. "mi mi-delivery"
  readonly icon = input('');
  readonly iconColor = input<IconSeverity>('primary');
  readonly collapsible = input(false, { transform: booleanAttribute });
  // Content hidden: also [(collapsed)]
  readonly collapsed = input(false, { transform: booleanAttribute });
  readonly collapsedChange = output<boolean>();
  // Level of the label in the page, for screen readers (3: like an <h3>)
  readonly headingLevel = input(3);

  protected readonly headerTpl = contentChild<TemplateRef<PanelHeaderContext>>('header');
  protected readonly id = `m-panel-${nextId++}`;
  // Follows [collapsed], then the clicks
  private readonly state = linkedSignal(() => this.collapsed());
  protected readonly isCollapsed = computed(() => this.collapsible() && this.state());

  // Arrow function: given to the custom header
  readonly toggle = () => {
    if (!this.collapsible()) return;
    this.state.set(!this.state());
    this.collapsedChange.emit(this.state());
  };
}
