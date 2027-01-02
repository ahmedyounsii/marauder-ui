import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import type { TreeNode } from '../tree/tree.component';
import { TreeSelectComponent } from './tree-select.component';

@Component({
  imports: [FormsModule, TreeSelectComponent],
  template: `
    <m-tree-select
      ariaLabel="Category"
      placeholder="Choose"
      showClear
      [filter]="filter()"
      [nodes]="nodes"
      [selectionMode]="mode()"
      [disabled]="disabled()"
      [(ngModel)]="value"
    />
  `,
})
class HostComponent {
  readonly nodes: TreeNode[] = [
    {
      key: 'clothes',
      label: 'Clothes',
      children: [
        { key: 'shirt', label: 'Shirt' },
        { key: 'hat', label: 'Hat' },
      ],
    },
    { key: 'mug', label: 'Mug' },
  ];
  readonly mode = signal<'single' | 'multiple' | 'checkbox'>('single');
  readonly filter = signal(false);
  readonly disabled = signal(false);
  readonly value = signal<unknown>(null);
}

const row = (text: string) => byText('.row', text);
const chips = () => findAll('.chip').map((chip) => chip.innerText.trim());
const open = async () => {
  await userEvent.click(find('.trigger'));
  await expect.poll(() => findAll('.row').length).toBeGreaterThan(0);
};

describe('TreeSelectComponent', () => {
  it('picks a node and closes', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await open();
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.click(row('Mug'));
    expect(host.value()).toBe('mug');
    await expect.poll(() => findAll('.row').length).toBe(0);
    expect(find('.trigger').innerText.trim()).toBe('Mug');
    await expect.poll(() => document.activeElement).toBe(find('.trigger'));
  });

  it('picks with the keyboard, and shows where the value is', async () => {
    const { componentInstance: host } = await render(HostComponent);
    find('.trigger').focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Clothes');
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Shirt');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => host.value()).toBe('shirt');
    await userEvent.click(find('.clear'));
    expect(host.value()).toBe(null);
  });

  it('adds and takes out nodes', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.mode.set('multiple');
    host.value.set(['shirt']);
    await expect.poll(chips).toEqual(['Shirt']);
    await open();
    await userEvent.click(row('Mug'));
    await expect.poll(() => host.value()).toEqual(['shirt', 'mug']);
    await userEvent.click(row('Shirt'));
    await expect.poll(() => host.value()).toEqual(['mug']);
    await userEvent.click(find('.chip-remove'));
    await expect.poll(() => host.value()).toEqual([]);
  });

  it('shows a ticked parent alone', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.mode.set('checkbox');
    await expect.poll(() => findAll('.trigger').length).toBe(1);
    await open();
    await userEvent.click(row('Clothes'));
    await expect.poll(chips).toEqual(['Clothes']);
    expect([...(host.value() as string[])].sort()).toEqual(['clothes', 'hat', 'shirt']);
    await userEvent.click(find('.chip-remove'));
    await expect.poll(() => host.value()).toEqual([]);
  });

  it('searches in the tree', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.filter.set(true);
    await expect.poll(() => findAll('.trigger').length).toBe(1);
    await open();
    await expect.poll(() => document.activeElement?.tagName).toBe('INPUT');
    await userEvent.keyboard('hat');
    await expect.poll(() => findAll('.row').map((r) => r.innerText.trim())).toEqual(['Clothes', 'Hat']);
  });

  it('does not open while disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.disabled.set(true);
    await expect.poll(() => find<HTMLButtonElement>('.trigger').disabled).toBe(true);
    find('.chevron').click();
    expect(findAll('.row').length).toBe(0);
  });
});
