import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { CommandPaletteComponent, type CommandPaletteItem } from './command-palette.component';

@Component({
  imports: [CommandPaletteComponent],
  template: `
    <button class="before">Before</button>
    <m-command-palette hotkey="ctrl+k" [items]="items" [(open)]="open" (run)="ran.push($event.label)" />
  `,
})
class HostComponent {
  readonly open = signal(false);
  readonly done: string[] = [];
  readonly ran: string[] = [];
  readonly items: CommandPaletteItem[] = [
    { label: 'Invoices', group: 'Pages', keywords: 'bill', command: () => this.done.push('invoices') },
    { label: 'Archive', group: 'Pages', disabled: true },
    { label: 'New invoice', group: 'Actions', shortcut: 'Ctrl+N' },
    { label: 'Settings', group: 'Pages' },
  ];
}

const labels = () => findAll('.item .texts').map((item) => item.innerText.trim());
const active = () => find('.item.active .texts').innerText.trim();
const openIt = async () => {
  find('.before').focus();
  await userEvent.keyboard('{Control>}k{/Control}');
  await expect.poll(() => document.activeElement?.getAttribute('role')).toBe('combobox');
};

describe('CommandPaletteComponent', () => {
  it('opens with its hotkey, and gives the focus back', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await openIt();
    expect(labels()).toEqual(['Invoices', 'Archive', 'Settings', 'New invoice']);
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => host.open()).toBe(false);
    await expect.poll(() => document.activeElement).toBe(find('.before'));
  });

  it('runs a command with the keyboard, not the disabled ones', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await openIt();
    expect(active()).toBe('Invoices');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(active).toBe('Settings');
    await userEvent.keyboard('{ArrowUp}{Enter}');
    await expect.poll(() => host.open()).toBe(false);
    expect(host.done).toEqual(['invoices']);
    expect(host.ran).toEqual(['Invoices']);
  });

  it('finds by words, also by the group and the keywords', async () => {
    await render(HostComponent);
    await openIt();
    await userEvent.keyboard('inv act');
    await expect.poll(labels).toEqual(['New invoice']);
    await userEvent.clear(find('[role=combobox]'));
    await userEvent.keyboard('BILL');
    await expect.poll(labels).toEqual(['Invoices']);
    await userEvent.keyboard('zzz');
    await expect.poll(() => findAll('.empty').length).toBe(1);
  });

  it('runs a command with the mouse', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await openIt();
    await userEvent.click(byText('.item', 'New invoice'));
    expect(host.ran).toEqual(['New invoice']);
  });
});
