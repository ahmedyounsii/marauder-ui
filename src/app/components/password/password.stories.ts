import { FormsModule } from '@angular/forms';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { PasswordComponent } from './password.component';

type PasswordArgs = {
  model: string;
  placeholder: string;
  feedback: boolean;
  toggleMask: boolean;
  disabled: boolean;
  fluid: boolean;
};

const meta: Meta<PasswordArgs> = {
  title: 'Forms/Password',
  component: PasswordComponent,
  decorators: [moduleMetadata({ imports: [FormsModule, PasswordComponent] })],
  args: { model: '', placeholder: '', feedback: false, toggleMask: true, disabled: false, fluid: false },
  render: (args) => ({
    props: args,
    template: `
      <label for="story-password" style="display:block;margin-bottom:6px;font-size:14px">Mot de passe</label>
      <m-password inputId="story-password" autocomplete="new-password" [placeholder]="placeholder" [feedback]="feedback"
        [toggleMask]="toggleMask" [fluid]="fluid" [disabled]="disabled" [(ngModel)]="model" />`,
  }),
};
export default meta;
type Story = StoryObj<PasswordArgs>;

export const Playground: Story = {};
export const WeakPassword: Story = { args: { feedback: true, model: 'abc' } };
export const MediumPassword: Story = { args: { feedback: true, model: 'abc123' } };
export const StrongPassword: Story = { args: { feedback: true, model: 'Exemple2026' } };
