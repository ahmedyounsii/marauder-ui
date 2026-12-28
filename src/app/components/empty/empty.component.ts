import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import { ButtonComponent } from '../button/button.component';
import { IconComponent } from '../icon/icon.component';

// Placeholder displayed when a list has no data; the button only shows when buttonLabel is set
@Component({
    selector: 'm-empty',
    imports: [ButtonComponent, IconComponent],
    templateUrl: './empty.component.html',
    styleUrl: './empty.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmptyComponent {
  @Input() title = '';
  @Input() description = '';
  @Input() icon = 'mi mi-search-1';
  @Input() buttonLabel = '';
  @Input() buttonIcon = '';
  @Output() doAction = new EventEmitter<void>();
}
