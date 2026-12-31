import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ConfirmService } from '../../services/confirm/confirm.service';
import { ButtonComponent } from '../button/button.component';
import { ConfirmDialogComponent } from './confirm-dialog.component';

@Component({
  selector: 'story-confirm',
  imports: [ButtonComponent, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:12px">
      <m-button (click)="ask()">Confirm an order</m-button>
      <m-button severity="danger" variant="outlined" (click)="remove()">Delete a design</m-button>
    </div>
    <p role="status" style="margin-top:12px">{{ answer() }}</p>
    <m-confirm-dialog />
  `,
})
class ConfirmStory {
  private confirm = inject(ConfirmService);
  readonly answer = signal('');

  async ask() {
    const accepted = await this.confirm.ask({
      header: 'Confirm the order',
      message: 'You will pay on delivery.',
      acceptLabel: 'Order',
    });
    this.show(accepted);
  }

  async remove() {
    this.show(await this.confirm.confirmDelete('This design will be deleted for good.'));
  }

  private show(accepted: boolean) {
    this.answer.set(accepted ? 'Answer: yes' : 'Answer: no');
  }
}

const meta: Meta = {
  title: 'Overlays/ConfirmDialog',
  component: ConfirmDialogComponent,
  parameters: {
    docs: {
      story: { inline: false, height: '320px' },
      description: {
        component:
          'Styled replacement for `window.confirm()`. Mount `<m-confirm-dialog />` once in the app root, then call `await confirmService.ask({...})` or `confirmDelete(message)` from anywhere.',
      },
    },
  },
};
export default meta;

export const Playground: StoryObj = {
  render: () => ({ template: '<story-confirm />', moduleMetadata: { imports: [ConfirmStory] } }),
};
