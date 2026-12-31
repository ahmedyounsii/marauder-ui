import type { Meta, StoryObj } from '@storybook/angular-vite';
import { MessageComponent, type MessageSeverity } from './message.component';

type MessageArgs = { severity: MessageSeverity; text: string };

const meta: Meta<MessageArgs> = {
  title: 'Feedback/Message',
  component: MessageComponent,
  argTypes: { severity: { control: 'inline-radio', options: ['success', 'info', 'warn', 'error'] } },
  args: { severity: 'info', text: 'Delivery takes 2 to 4 days.' },
};
export default meta;
type Story = StoryObj<MessageArgs>;

export const Info: Story = {};
export const Success: Story = { args: { severity: 'success', text: 'Your order is saved.' } };
export const Warning: Story = { args: { severity: 'warn', text: "The image is small, so the print will be blurry." } };
export const Error: Story = { args: { severity: 'error', text: 'Wrong email or password.' } };
