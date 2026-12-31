import type { Meta, StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { EmptyComponent } from './empty.component';

const meta: Meta<EmptyComponent> = {
  title: 'Feedback/Empty',
  component: EmptyComponent,
  args: {
    title: 'No designs',
    description: 'Your saved designs will show up here.',
    icon: 'mi mi-search-1',
    buttonLabel: 'Create a design',
    buttonIcon: 'mi mi-add',
    doAction: fn() as never,
  },
};
export default meta;
type Story = StoryObj<EmptyComponent>;

export const Playground: Story = {};
export const WithoutButton: Story = { args: { buttonLabel: '' } };
