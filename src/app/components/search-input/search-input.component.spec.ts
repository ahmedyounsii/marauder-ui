import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, render } from '../../../testing/render';
import { SearchInputComponent } from './search-input.component';

@Component({
  imports: [SearchInputComponent],
  template: `<m-search-input
    [placeholder]="placeholder()"
    [value]="value()"
    (valueChange)="search($event)"
  />`,
})
class HostComponent {
  readonly placeholder = signal('');
  readonly value = signal('');
  readonly searches: string[] = [];

  search(value: string) {
    this.value.set(value);
    this.searches.push(value);
  }
}

const field = () => find<HTMLInputElement>('m-search-input input');

describe('SearchInputComponent', () => {
  it('searches once, when the typing pauses', async () => {
    const { componentInstance: host } = await render(HostComponent);
    // At once: a slow machine could otherwise pause between two keys
    for (const text of ['s', 'sh', 'shoe']) {
      field().value = text;
      field().dispatchEvent(new Event('input', { bubbles: true }));
    }
    expect(host.searches).toEqual([]);
    await expect.poll(() => host.searches).toEqual(['shoe']);
    await userEvent.clear(field());
    await expect.poll(() => host.searches).toEqual(['shoe', '']);
  });

  it('follows the value given', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.value.set('hat');
    await expect.poll(() => field().value).toBe('hat');
    expect(host.searches).toEqual([]);
  });

  it('is named by its placeholder', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(field().placeholder).toBe('Search...');
    expect(field().getAttribute('aria-label')).toBe('Search...');
    host.placeholder.set('Find a product');
    await expect.poll(() => field().getAttribute('aria-label')).toBe('Find a product');
    expect(await accessibilityProblems()).toEqual([]);
  });
});
