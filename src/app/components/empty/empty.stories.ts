import type { Meta, StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { EmptyComponent } from './empty.component';

const meta: Meta<EmptyComponent> = {
  title: 'Feedback/Empty',
  component: EmptyComponent,
  args: {
    title: 'Aucun design',
    description: 'Vos designs enregistrés apparaîtront ici.',
    icon: 'mi mi-search-1',
    buttonLabel: 'Créer un design',
    buttonIcon: 'mi mi-add',
    doAction: fn() as never,
  },
};
export default meta;
type Story = StoryObj<EmptyComponent>;

export const Playground: Story = {};
export const WithoutButton: Story = { args: { buttonLabel: '' } };
