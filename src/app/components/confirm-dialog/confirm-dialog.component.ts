import { Component, inject } from '@angular/core';
import { ConfirmService } from '../../services/confirm/confirm.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { ButtonComponent } from '../button/button.component';
import { DialogComponent } from '../../shared/ui/dialog/dialog.component';

@Component({
    selector: 'm-confirm-dialog',
    imports: [UiTranslatePipe, ButtonComponent, DialogComponent],
    templateUrl: './confirm-dialog.component.html',
    styleUrls: ['../../shared/base.scss', './confirm-dialog.component.scss'],
})
export class ConfirmDialogComponent {
  confirm = inject(ConfirmService);

  // Closing with the X, Escape or the mask counts as "Cancel"
  onOpenChange(open: boolean) {
    if (!open) this.confirm.close(false);
  }
}
