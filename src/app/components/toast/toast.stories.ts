import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AppToast, ToastService } from '../../services/toast/toast.service';
import { ToastComponent } from './toast.component';

const TOASTS: AppToast[] = [
  { type: 'success', title: 'Design enregistré', message: 'Vous le trouverez dans vos designs.', icon: 'mi mi-tick-circle' },
  { type: 'info', title: 'Nouveau message', message: 'Un client vous a écrit.', icon: 'mi mi-mail', link: { commands: ['/messages'] } },
  { type: 'warn', title: 'Stock faible', message: 'Il reste 2 t-shirts noirs.', icon: 'mi mi-warning-triangle' },
  { type: 'error', title: 'Envoi impossible', message: 'Vérifiez votre connexion.', icon: 'mi mi-close-circle' },
];

@Component({
  selector: 'story-toast',
  imports: [ToastComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:12px">
      @for (toast of toasts; track toast.type) {
        <button type="button" class="m-btn m-btn-secondary m-btn-outlined" (click)="service.show(toast)">
          <span>{{ toast.type }}</span>
        </button>
      }
    </div>
    <m-toast />
  `,
})
class ToastStory {
  readonly service = inject(ToastService);
  readonly toasts = TOASTS;
}

const meta: Meta = {
  title: 'Overlays/Toast',
  component: ToastComponent,
  parameters: {
    docs: {
      story: { inline: false, height: '260px' },
      description: {
        component:
          'Mount `<m-toast />` once in the app root, then call `toastService.show({ type, title, message })`. One toast at a time, hidden after 5 seconds.',
      },
    },
  },
};
export default meta;

export const Playground: StoryObj = {
  render: () => ({ template: '<story-toast />', moduleMetadata: { imports: [ToastStory] } }),
};
