import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, findAll, focused, render } from '../../../testing/render';
import { SelectButtonComponent, toSelectOptions } from './selectbutton.component';

@Component({
  imports: [SelectButtonComponent],
  template: `
    <m-selectbutton
      ariaLabel="View"
      [options]="options()"
      [disabled]="disabled()"
      [(value)]="value"
    />
    <button id="after">After</button>
  `,
})
class HostComponent {
  readonly options = signal([
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week', disabled: true },
    { value: 'month', label: 'Month', count: 3 },
    { value: 'year', label: 'Year', count: 0 },
  ]);
  readonly disabled = signal(false);
  readonly value = signal<string | null>(null);
}

const buttons = () => findAll<HTMLButtonElement>('m-selectbutton button');
const pressed = () =>
  buttons()
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.querySelector('.label')?.textContent);

describe('SelectButtonComponent', () => {
  it('picks one option with the mouse', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(pressed()).toEqual([]);
    await userEvent.click(buttons()[0]);
    expect(host.value()).toBe('day');
    await userEvent.click(buttons()[2]);
    expect(host.value()).toBe('month');
    await expect.poll(pressed).toEqual(['Month']);
  });

  it('moves with the arrows, past the disabled option, and picks with Enter or Space', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(buttons()[0]);
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toContain('Month');
    expect(host.value()).toBe('day');
    await userEvent.keyboard('{Enter}');
    expect(host.value()).toBe('month');
    await userEvent.keyboard('{End} ');
    expect(host.value()).toBe('year');
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('Day');
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toBe('Year');
    await userEvent.keyboard('{Home}');
    expect(focused()).toBe('Day');
  });

  it('has only the picked option in the Tab order, or the first one', async () => {
    const { componentInstance: host } = await render(HostComponent);
    const order = () => buttons().map((button) => button.tabIndex);
    expect(order()).toEqual([0, -1, -1, -1]);
    host.value.set('month');
    await expect.poll(order).toEqual([-1, -1, 0, -1]);
    // Picked, but it can't get the focus
    host.value.set('week');
    await expect.poll(order).toEqual([0, -1, -1, -1]);
  });

  it('does not change when disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(buttons().map((button) => button.disabled)).toEqual([false, true, false, false]);
    host.disabled.set(true);
    await expect.poll(() => buttons().every((button) => button.disabled)).toBe(true);
    buttons()[0].click();
    expect(host.value()).toBeNull();
  });

  it('shows the counts, but not 0', async () => {
    await render(HostComponent);
    expect(findAll('.count').map((count) => count.innerText)).toEqual(['3']);
  });

  it('makes options from values', () => {
    expect(toSelectOptions([1, 2], (value) => `n${value}`)).toEqual([
      { value: 1, label: 'n1' },
      { value: 2, label: 'n2' },
    ]);
  });

  it('has no accessibility problem', async () => {
    await render(HostComponent);
    expect(await accessibilityProblems()).toEqual([]);
  });
});
