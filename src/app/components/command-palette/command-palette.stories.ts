import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { fn } from 'storybook/test';
import { ButtonComponent } from '../button/button.component';
import { CommandPaletteComponent, type CommandPaletteItem } from './command-palette.component';

const ITEMS: CommandPaletteItem[] = [
  { label: 'Orders', group: 'Pages', icon: 'mi mi-cart-1', description: 'All the orders of the shop' },
  { label: 'Customers', group: 'Pages', icon: 'mi mi-users', keywords: 'clients people' },
  { label: 'Settings', group: 'Pages', icon: 'mi mi-settings-1', shortcut: 'Ctrl+,' },
  { label: 'New order', group: 'Actions', icon: 'mi mi-add', shortcut: 'Ctrl+N' },
  { label: 'Export the orders', group: 'Actions', icon: 'mi mi-download-1' },
  { label: 'Delete the shop', group: 'Actions', icon: 'mi mi-trash-1', disabled: true },
];

type CommandPaletteArgs = { open: boolean; hotkey: string; loading: boolean; run: () => void };

const meta: Meta<CommandPaletteArgs> = {
  title: 'Navigation/CommandPalette',
  component: CommandPaletteComponent,
  decorators: [moduleMetadata({ imports: [CommandPaletteComponent, ButtonComponent] })],
  parameters: {
    docs: {
      story: { inline: false, height: '480px' },
      description: {
        component:
          'Search over the commands of the app, once in its root. `hotkey` opens it: `mod+k` is Ctrl + K, or Cmd + K on a Mac. Each command has a `command` function, and `(run)` gives it too. To search on a server, set `[filter]="false"` and listen to `(queryChange)`.',
      },
    },
  },
  args: { open: false, hotkey: 'mod+k', loading: false, run: fn() as never },
  render: (args) => ({
    props: { ...args, items: ITEMS },
    template: `
      <m-button icon="mi mi-search-1" severity="secondary" variant="outlined" (click)="open = true">Search</m-button>
      <m-command-palette [items]="items" [hotkey]="hotkey" [loading]="loading" [(open)]="open" (run)="run()" />`,
  }),
};
export default meta;
type Story = StoryObj<CommandPaletteArgs>;

export const Playground: Story = {};
export const Open: Story = { args: { open: true } };
