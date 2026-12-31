import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { CurrencySelectComponent } from './currency-select.component';

@Component({
  imports: [ReactiveFormsModule, CurrencySelectComponent],
  template: `
    <m-currency-select [codes]="['tnd', 'EUR', 'USD']" [formControl]="control" />
    <button id="after" style="position: fixed; right: 0; bottom: 0">After</button>
  `,
})
class HostComponent {
  readonly control = new FormControl<string | null>(null, Validators.required);
}

const trigger = () => find<HTMLButtonElement>('m-currency-select .trigger');
const options = () => findAll('[role=option]').map((option) => option.innerText);

describe('CurrencySelectComponent', () => {
  // The mouse stays where it is for the next files, whose components open under it
  afterEach(() => userEvent.hover(find('#after')));

  it('offers the currencies asked, and gives the code', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(trigger());
    await expect.poll(() => options().length).toBe(3);
    await userEvent.click(byText('[role=option]', 'EUR'));
    expect(host.control.value).toBe('EUR');
    expect(host.control.valid).toBe(true);
    await expect.poll(() => trigger().innerText).toContain('EUR');
  });

  it('is searched by name or by code with the keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    for (const [search, code] of [
      ['dinar', 'TND'],
      ['usd', 'USD'],
    ]) {
      trigger().focus();
      await userEvent.keyboard('{Enter}');
      await expect.poll(() => document.activeElement?.tagName).toBe('INPUT');
      await userEvent.keyboard(search);
      await expect.poll(() => options().length).toBe(1);
      await userEvent.keyboard('{Enter}');
      expect(host.control.value).toBe(code);
      await expect.poll(() => trigger().getAttribute('aria-expanded')).toBe('false');
    }
  });

  it('follows the value given, in small letters too, and is emptied by its button', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('tnd');
    await expect.poll(() => trigger().innerText).toContain('TND');
    await userEvent.click(find('.clear'));
    expect(host.control.value).toBeNull();
    await expect.poll(() => trigger().innerText).toContain('Choose a currency');
  });

  it('is touched when left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    trigger().focus();
    expect(host.control.touched).toBe(false);
    await userEvent.keyboard('{Tab}');
    expect(host.control.touched).toBe(true);
  });

  it('is disabled by the form', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.disable();
    await expect.poll(() => trigger().disabled).toBe(true);
    host.control.enable();
    await expect.poll(() => trigger().disabled).toBe(false);
  });

  it('is accessible while open', async () => {
    await render(HostComponent);
    await userEvent.click(trigger());
    await expect.poll(() => options().length).toBe(3);
    await expect.poll(accessibilityProblems).toEqual([]);
  });
});
