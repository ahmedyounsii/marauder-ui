import type { Meta, StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { SearchInputComponent } from './search-input.component';

const meta: Meta<SearchInputComponent> = {
  title: 'Forms/SearchInput',
  component: SearchInputComponent,
  args: { value: '', placeholder: 'Rechercher un design...', valueChange: fn() as never },
};
export default meta;
type Story = StoryObj<SearchInputComponent>;

/** `valueChange` is emitted 300 ms after the last key. */
export const Playground: Story = {};
export const Filled: Story = { args: { value: 'vintage' } };
