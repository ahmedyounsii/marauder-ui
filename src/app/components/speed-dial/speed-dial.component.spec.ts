import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { SpeedDialComponent, type SpeedDialDirection, type SpeedDialItem } from './speed-dial.component';

@Component({
  imports: [SpeedDialComponent],
  template: `
    <div style="padding: 240px">
      <m-speed-dial [items]="items" [direction]="direction()" />
    </div>
    <button class="after">After</button>
  `,
})
class HostComponent {
  readonly direction = signal<SpeedDialDirection>('up');
  readonly done: string[] = [];
  readonly items: SpeedDialItem[] = [
    { label: 'Edit', icon: 'mi mi-edit-1', command: () => this.done.push('edit') },
    { label: 'Locked', icon: 'mi mi-lock-1', disabled: true },
    { label: 'Share', icon: 'mi mi-share-1', command: () => this.done.push('share') },
  ];
}

const trigger = () => find('.trigger');
const focusedLabel = () => document.activeElement?.getAttribute('aria-label');

describe('SpeedDialComponent', () => {
  it('runs an action, then closes', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(trigger());
    await expect.poll(() => findAll('.action').length).toBe(3);
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.click(byText('.action', 'Share'));
    expect(host.done).toEqual(['share']);
    await expect.poll(() => findAll('.action').length).toBe(0);
    expect(document.activeElement).toBe(trigger());
  });

  it('follows the arrows, away from the button', async () => {
    const { componentInstance: host } = await render(HostComponent);
    trigger().focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(focusedLabel).toBe('Edit');
    await userEvent.keyboard('{ArrowUp}');
    expect(focusedLabel()).toBe('Share');
    await userEvent.keyboard('{Home}');
    expect(focusedLabel()).toBe('Edit');
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => findAll('.action').length).toBe(0);
    host.direction.set('down');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focusedLabel).toBe('Edit');
    await userEvent.keyboard('{ArrowDown}');
    expect(focusedLabel()).toBe('Share');
  });

  it('closes with a press or the focus elsewhere', async () => {
    await render(HostComponent);
    await userEvent.click(trigger());
    await expect.poll(() => findAll('.action').length).toBe(3);
    await userEvent.click(find('.after'));
    await expect.poll(() => findAll('.action').length).toBe(0);
  });
});
