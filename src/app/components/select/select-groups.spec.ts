import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { SelectComponent } from './select.component';

@Component({
  imports: [FormsModule, SelectComponent],
  template: `
    <m-select
      filter
      ariaLabel="City"
      optionLabel="name"
      optionValue="id"
      optionGroup="country"
      [options]="options()"
      [virtualScroll]="virtual()"
      [(ngModel)]="value"
    />
  `,
})
class HostComponent {
  readonly options = signal<{ id: number; name: string; country?: string }[]>([
    { id: 1, name: 'Tunis', country: 'Tunisia' },
    { id: 2, name: 'Paris', country: 'France' },
    { id: 3, name: 'Sfax', country: 'Tunisia' },
    { id: 4, name: 'Elsewhere' },
  ]);
  readonly virtual = signal(false);
  readonly value = signal<unknown>(null);
}

const lines = () => findAll('.list > :not(.gap)').map((line) => line.innerText.trim());
const active = () => find('.option.active').innerText.trim();

describe('SelectComponent: groups and many options', () => {
  it('puts the options under the title of their group', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(find('.trigger'));
    await expect.poll(lines).toEqual(['Elsewhere', 'Tunisia', 'Tunis', 'Sfax', 'France', 'Paris']);
    await expect.poll(accessibilityProblems).toEqual([]);
    // The arrows skip the titles
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await expect.poll(active).toBe('Paris');
    await userEvent.keyboard('{Enter}');
    expect(host.value()).toBe(2);
    await userEvent.click(find('.trigger'));
    await expect.poll(active).toBe('Paris');
    await userEvent.keyboard('sf');
    await expect.poll(lines).toEqual(['Tunisia', 'Sfax']);
  });

  it('only draws the visible options', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.virtual.set(true);
    host.options.set(
      Array.from({ length: 5000 }, (_, i) => ({
        id: i,
        name: `City ${i}`,
        country: `Country ${Math.floor(i / 100)}`,
      })),
    );
    host.value.set(4000);
    await userEvent.click(find('.trigger'));
    await expect.poll(active).toBe('City 4000');
    await expect.poll(() => findAll('.option').length).toBeLessThan(40);
    const box = () => {
      const list = find('.list').getBoundingClientRect();
      const option = find('.option.active').getBoundingClientRect();
      const inside = option.top >= list.top - 1 && option.bottom <= list.bottom + 1;
      return inside || [option.top, option.bottom, list.top, list.bottom];
    };
    await expect.poll(box).toBe(true);
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(active).toBe('City 4001');
    expect(box()).toBe(true);
    // Around the end
    await userEvent.keyboard('{Control>}a{/Control}4999');
    await expect.poll(active).toBe('City 4999');
    await userEvent.keyboard('{Enter}');
    expect(host.value()).toBe(4999);
  });
});
