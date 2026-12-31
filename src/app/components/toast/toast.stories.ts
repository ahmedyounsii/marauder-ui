import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { AppToast, ToastService } from '../../services/toast/toast.service';
import { ButtonComponent } from '../button/button.component';
import { ToastComponent } from './toast.component';

const TOASTS: AppToast[] = [
  { type: 'success', title: 'Design saved', message: 'You will find it in your designs.' },
  { type: 'info', title: 'New message', message: 'A customer wrote to you.', icon: 'mi mi-mail', link: { commands: ['/messages'] } },
  { type: 'warn', title: 'Low stock', message: '2 black T-shirts left.' },
  { type: 'error', title: "Couldn't send", message: 'Check your connection.' },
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
