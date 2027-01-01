import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, focused, render } from '../../../testing/render';
import { type CascadeOption, CascadeSelectComponent } from './cascade-select.component';

@Component({
  imports: [FormsModule, CascadeSelectComponent],
  template: `
    <m-cascade-select
      ariaLabel="City"
      [options]="options()"
      [selectParents]="parents()"
      [(ngModel)]="value"
      (loadChildren)="asked.push($event.value)"
    />
  `,
})
class HostComponent {
  readonly options = signal<CascadeOption<string>[]>([
    {
      value: 'tn',
      label: 'Tunisia',
      children: [
        { value: 'sousse', label: 'Sousse', children: [{ value: 'hs', label: 'Hammam Sousse' }] },
        { value: 'sfax', label: 'Sfax' },
      ],
    },
    { value: 'fr', label: 'France', leaf: false },
  ]);
  readonly parents = signal(false);
  readonly value = signal<string | null>(null);
  readonly asked: string[] = [];
}

const lists = () =>
  findAll('.list').map((list) =>
    [...list.querySelectorAll<HTMLElement>('.option')].map((option) => option.innerText.trim()),
  );
const field = () => find('.trigger').innerText.trim();
const option = (text: string) => byText('.option', text);

describe('CascadeSelectComponent', () => {
  it('picks step by step', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(find('.trigger'));
    await userEvent.click(option('Tunisia'));
    await userEvent.click(option('Sousse'));
    await expect
      .poll(lists)
      .toEqual([['Tunisia', 'France'], ['Sousse', 'Sfax'], ['Hammam Sousse']]);
    expect(host.value()).toBe(null);
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.click(option('Hammam Sousse'));
    expect(host.value()).toBe('hs');
    await expect.poll(field).toBe('Tunisia / Sousse / Hammam Sousse');
    await expect.poll(lists).toEqual([]);
  });

  it('picks with the keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    find('.trigger').focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focused).toBe('Tunisia');
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(focused).toBe('Sousse');
    await userEvent.keyboard('sf');
    await expect.poll(focused).toBe('Sfax');
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(focused).toBe('Tunisia');
    await expect.poll(() => lists().length).toBe(1);
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(focused).toBe('Sousse');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focused).toBe('Sfax');
    await userEvent.keyboard('{Enter}');
    expect(host.value()).toBe('sfax');
    await expect.poll(() => document.activeElement).toBe(find('.trigger'));
    // Opens where the value is
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focused).toBe('Sfax');
  });

  it('loads the children of an option', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(find('.trigger'));
    await userEvent.click(option('France'));
    expect(host.asked).toEqual(['fr']);
    await expect.poll(() => findAll('.loading').length).toBe(1);
    host.options.update(([tunisia, france]) => [
      tunisia,
      { ...france, children: [{ value: 'paris', label: 'Paris' }] },
    ]);
    await expect.poll(() => lists()[1]).toEqual(['Paris']);
    expect(findAll('.loading').length).toBe(0);
  });

  it('stops at a parent with selectParents', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.parents.set(true);
    await userEvent.click(find('.trigger'));
    await userEvent.dblClick(option('Tunisia'));
    await expect.poll(() => host.value()).toBe('tn');
  });
});
