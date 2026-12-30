import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import {
  accessibilityProblems,
  byText,
  find,
  findAll,
  focused,
  render,
} from '../../../testing/render';
import { ButtonComponent } from '../button/button.component';
import type { MenuItem } from './menu-panel.component';
import { ContextMenuDirective, MenuComponent, MenuTriggerDirective } from './menu.component';

@Component({
  imports: [ButtonComponent, ContextMenuDirective, MenuComponent, MenuTriggerDirective],
  template: `
    <m-button id="trigger" severity="secondary" [mMenuTrigger]="menu">Actions</m-button>
    <div id="area" style="height: 200px" [mContextMenu]="menu">Area</div>
    <m-menu
      #menu
      ariaLabel="Actions"
      [items]="items"
      (itemClick)="picked.set($event.item.label!)"
    />
  `,
})
class HostComponent {
  readonly picked = signal('');
  readonly command = vi.fn();
  readonly items: MenuItem[] = [
    { label: 'Edit', command: this.command },
    { label: 'Export', items: [{ label: 'PDF' }, { label: 'CSV' }] },
    { label: 'Archive', disabled: true },
    { separator: true },
    { label: 'Grid', checked: true },
    { label: 'Delete', danger: true },
  ];
}

const trigger = () => find('#trigger button');
const panels = () => findAll('.panel.open').length;

describe('MenuComponent', () => {
  async function openByKey() {
    const { componentInstance: host } = await render(HostComponent);
    trigger().focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(focused).toBe('Edit');
    return host;
  }

  it('tells the state of its trigger', async () => {
    await render(HostComponent);
    expect(trigger().getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(trigger());
    await expect.poll(() => trigger().getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(trigger());
    await expect.poll(() => trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('calls the command of the picked item, then gives the focus back', async () => {
    const host = await openByKey();
    await userEvent.keyboard('{Enter}');
    expect(host.command).toHaveBeenCalledOnce();
    expect(host.picked()).toBe('Edit');
    await expect.poll(panels).toBe(0);
    expect(focused()).toBe('Actions');
  });

  it('moves with the arrows, Home, End and letters', async () => {
    await openByKey();
    await userEvent.keyboard('{ArrowUp}');
    expect(focused()).toBe('Delete');
    await userEvent.keyboard('{ArrowDown}');
    expect(focused()).toBe('Edit');
    await userEvent.keyboard('{End}');
    expect(focused()).toBe('Delete');
    await userEvent.keyboard('g');
    expect(focused()).toBe('Grid');
  });

  it('opens and leaves a submenu', async () => {
    const host = await openByKey();
    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await expect.poll(focused).toBe('PDF');
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toBe('Export');
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(focused).toBe('PDF');
    await userEvent.keyboard('{Escape}');
    await expect.poll(panels).toBe(1);
    await userEvent.hover(byText('.item', 'Export'));
    await userEvent.click(byText('.item', 'Export'));
    await expect.poll(panels).toBe(2);
    await userEvent.click(byText('.item', 'CSV'));
    expect(host.picked()).toBe('CSV');
    await expect.poll(panels).toBe(0);
  });

  it('does nothing on a disabled item', async () => {
    const host = await openByKey();
    await userEvent.keyboard('a{Enter}');
    expect(focused()).toBe('Archive');
    expect(host.picked()).toBe('');
    expect(panels()).toBe(1);
  });

  it('closes on an outside press', async () => {
    await openByKey();
    await userEvent.click(find('#area'), { position: { x: 600, y: 150 } });
    await expect.poll(panels).toBe(0);
  });

  it('opens at the pointer with a right click', async () => {
    await render(HostComponent);
    await userEvent.click(find('#area'), { button: 'right', position: { x: 300, y: 50 } });
    await expect.poll(panels).toBe(1);
    const area = find('#area').getBoundingClientRect();
    await expect
      .poll(() => Math.round(find('.panel.open').getBoundingClientRect().left - area.left))
      .toBe(300);
  });

  it('is accessible while open', async () => {
    await openByKey();
    await expect.poll(accessibilityProblems).toEqual([]);
  });
});
