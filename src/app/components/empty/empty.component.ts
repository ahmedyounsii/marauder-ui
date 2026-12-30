import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonComponent } from '../button/button.component';
import { IconComponent } from '../icon/icon.component';

// Placeholder displayed when a list has no data; the button only shows when buttonLabel is set
@Component({
    selector: 'm-empty',
    imports: [ButtonComponent, IconComponent],
    templateUrl: './empty.component.html',
    styleUrls: ['../../shared/base.scss', './empty.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmptyComponent {
  readonly title = input('');
  readonly description = input('');
  readonly icon = input('mi mi-search-1');
  readonly buttonLabel = input('');
  readonly buttonIcon = input('');
  readonly doAction = output<void>();
}
