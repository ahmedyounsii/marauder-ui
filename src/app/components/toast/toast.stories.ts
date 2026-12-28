import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AppToast, ToastService } from '../../services/toast/toast.service';
import { ButtonComponent } from '../button/button.component';
import { ToastComponent } from './toast.component';

const TOASTS: AppToast[] = [
  { type: 'success', title: 'Design enregistré', message: 'Vous le trouverez dans vos designs.' },
  { type: 'info', title: 'Nouveau message', message: 'Un client vous a écrit.', icon: 'mi mi-mail', link: { commands: ['/messages'] } },
  { type: 'warn', title: 'Stock faible', message: 'Il reste 2 t-shirts noirs.' },
  { type: 'error', title: 'Envoi impossible', message: 'Vérifiez votre connexion.' },
];

@Component({
  selector: 'story-toast',
  imports: [ButtonComponent, ToastComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:12px">
      @for (toast of toasts; track toast.type) {
        <m-button severity="secondary" variant="outlined" (click)="service.show(toast)">{{ toast.type }}</m-button>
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
