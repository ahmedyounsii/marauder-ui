import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ConfirmService } from '../../services/confirm/confirm.service';
import { ConfirmDialogComponent } from './confirm-dialog.component';

@Component({
  selector: 'story-confirm',
  imports: [ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:12px">
      <button type="button" class="m-btn" (click)="ask()"><span>Confirmer une commande</span></button>
      <button type="button" class="m-btn m-btn-danger m-btn-outlined" (click)="remove()">
        <span>Supprimer un design</span>
      </button>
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
      header: 'Confirmer la commande',
      message: 'Vous paierez à la livraison.',
      acceptLabel: 'Commander',
    });
    this.show(accepted);
  }

  async remove() {
    this.show(await this.confirm.confirmDelete('Ce design sera supprimé définitivement.'));
  }

  private show(accepted: boolean) {
    this.answer.set(accepted ? 'Réponse : oui' : 'Réponse : non');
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
