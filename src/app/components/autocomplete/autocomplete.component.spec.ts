import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { AutocompleteComponent } from './autocomplete.component';

type City = { id: number; name: string };

@Component({
  imports: [ReactiveFormsModule, AutocompleteComponent],
  template: `
    <m-autocomplete
      ariaLabel="City"
      optionLabel="name"
      [options]="options()"
      [filter]="filter()"
      [forceSelection]="forceSelection()"
      [minLength]="minLength()"
      [limit]="limit()"
      [delay]="50"
      [loading]="loading()"
      [formControl]="control"
      (search)="searches.push($event)"
      (optionSelect)="picked.push($event)"
    />
    <button id="after" style="position: fixed; right: 0; bottom: 0">After</button>
  `,
})
class HostComponent {
  readonly control = new FormControl<City | string | null>(null, Validators.required);
  readonly options = signal<City[]>([
    { id: 1, name: 'Orléans' },
    { id: 2, name: 'Lyon' },
    { id: 3, name: 'New Orleans' },
    { id: 4, name: 'Lille' },
    { id: 5, name: 'Toulouse' },
  ]);
  readonly filter = signal(true);
  readonly forceSelection = signal(false);
  readonly minLength = signal(1);
  readonly limit = signal(50);
  readonly loading = signal(false);
  readonly searches: string[] = [];
  readonly picked: City[] = [];
}

const field = () => find<HTMLInputElement>('m-autocomplete input');
const isOpen = () => field().getAttribute('aria-expanded') === 'true';
const texts = () => findAll('[role=option]').map((option) => option.innerText.trim());
const active = () =>
  document.getElementById(field().getAttribute('aria-activedescendant') ?? '')?.innerText.trim();

describe('AutocompleteComponent', () => {
  // The mouse stays where it is for the next files, whose components open under it
  afterEach(() => userEvent.hover(find('#after')));

  it('suggests without accents, first the words that start with the text', async () => {
    await render(HostComponent);
    await userEvent.type(field(), 'l');
    await expect.poll(texts).toEqual(['Lyon', 'Lille', 'Orléans', 'New Orleans', 'Toulouse']);
    await userEvent.type(field(), '{Backspace}orle');
    await expect.poll(texts).toEqual(['Orléans', 'New Orleans']);
    expect(find('[role=status]').innerText).toBe('2 results');
    await userEvent.type(field(), 'x');
    await expect.poll(() => find('.empty').innerText.trim()).toBe('No results');
  });

  it('picks a suggestion with the mouse', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(field(), 'ly');
    await userEvent.click(byText('[role=option]', 'Lyon'));
    expect(host.control.value).toEqual({ id: 2, name: 'Lyon' });
    expect(host.picked).toEqual([{ id: 2, name: 'Lyon' }]);
    await expect.poll(isOpen).toBe(false);
    expect(field().value).toBe('Lyon');
    expect(document.activeElement).toBe(field());
  });

  it('picks a suggestion with the keyboard, going round the list', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(field(), 'li');
    await userEvent.clear(field());
    await userEvent.type(field(), 'orle');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(active).toBe('Orléans');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.poll(active).toBe('Orléans');
    await userEvent.keyboard('{ArrowUp}');
    await expect.poll(active).toBe('New Orleans');
    await userEvent.keyboard('{Enter}');
    expect(host.control.value).toEqual({ id: 3, name: 'New Orleans' });
    await expect.poll(isOpen).toBe(false);
  });

  it('opens with Alt + down, closes with Escape, which then empties the field', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(field());
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await expect.poll(isOpen).toBe(true);
    expect(active()).toBeUndefined();
    await userEvent.keyboard('{Escape}');
    await expect.poll(isOpen).toBe(false);
    await userEvent.type(field(), 'ly');
    await userEvent.keyboard('{Escape}');
    await expect.poll(isOpen).toBe(false);
    expect(host.control.value).toBe('ly');
    await userEvent.keyboard('{Escape}');
    expect(host.control.value).toBeNull();
    await expect.poll(() => field().value).toBe('');
  });

  it('keeps the text typed as the value', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(field(), 'Paris');
    expect(host.control.value).toBe('Paris');
    expect(host.control.valid).toBe(true);
    await userEvent.clear(field());
    expect(host.control.value).toBeNull();
    expect(host.control.hasError('required')).toBe(true);
  });

  it('with forceSelection, drops a text that is no option when left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.forceSelection.set(true);
    host.control.setValue({ id: 2, name: 'Lyon' });
    await expect.poll(() => field().value).toBe('Lyon');
    await userEvent.clear(field());
    await userEvent.type(field(), 'Paris');
    expect(host.control.value).toEqual({ id: 2, name: 'Lyon' });
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => field().value).toBe('');
    expect(host.control.value).toBeNull();
    // The name of an option, typed in full, picks it
    await userEvent.type(field(), 'orleans');
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => field().value).toBe('Orléans');
    expect(host.control.value).toEqual({ id: 1, name: 'Orléans' });
  });

  it('is touched when left, not while picking', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(field(), 'ly');
    await userEvent.click(byText('[role=option]', 'Lyon'));
    expect(host.control.touched).toBe(false);
    await userEvent.click(find('#after'));
    await expect.poll(() => host.control.touched).toBe(true);
  });

  it('waits for minLength letters, and shows at most limit suggestions', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.minLength.set(2);
    host.limit.set(1);
    await userEvent.type(field(), 'l');
    expect(isOpen()).toBe(false);
    await userEvent.type(field(), 'l');
    await expect.poll(isOpen).toBe(true);
    await expect.poll(texts).toEqual(['Lille']);
  });

  it('leaves the search to the app with filter off', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.filter.set(false);
    host.options.set([]);
    host.loading.set(true);
    await expect.poll(() => field().getAttribute('aria-busy')).toBe('true');
    // At once: a slow machine could otherwise pause between two keys
    for (const text of ['z', 'zz']) {
      field().value = text;
      field().dispatchEvent(new Event('input', { bubbles: true }));
    }
    await expect.poll(() => find('.empty').innerText.trim()).toBe('Loading...');
    await expect.poll(() => host.searches).toEqual(['zz']);
    host.options.set([{ id: 9, name: 'Nice' }]);
    host.loading.set(false);
    await expect.poll(texts).toEqual(['Nice']);
  });

  it('follows the value given, and is disabled by the form', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue({ id: 4, name: 'Lille' });
    await expect.poll(() => field().value).toBe('Lille');
    host.control.reset();
    await expect.poll(() => field().value).toBe('');
    await userEvent.type(field(), 'l');
    await expect.poll(isOpen).toBe(true);
    host.control.disable();
    await expect.poll(() => field().disabled).toBe(true);
    await expect.poll(isOpen).toBe(false);
  });

  it('is accessible while open', async () => {
    await render(HostComponent);
    await userEvent.type(field(), 'l');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(active).toBe('Lyon');
    await expect.poll(accessibilityProblems).toEqual([]);
  });
});
