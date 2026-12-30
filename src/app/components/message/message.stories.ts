import type { Meta, StoryObj } from '@storybook/angular-vite';
import { MessageComponent, type MessageSeverity } from './message.component';

type MessageArgs = { severity: MessageSeverity; text: string };

const meta: Meta<MessageArgs> = {
  title: 'Feedback/Message',
  component: MessageComponent,
  argTypes: { severity: { control: 'inline-radio', options: ['success', 'info', 'warn', 'error'] } },
  args: { severity: 'info', text: 'La livraison prend 2 à 4 jours.' },
};
export default meta;
type Story = StoryObj<MessageArgs>;

export const Info: Story = {};
export const Success: Story = { args: { severity: 'success', text: 'Votre commande est enregistrée.' } };
export const Warning: Story = { args: { severity: 'warn', text: "L'image est petite, l'impression sera floue." } };
export const Error: Story = { args: { severity: 'error', text: 'E-mail ou mot de passe incorrect.' } };
