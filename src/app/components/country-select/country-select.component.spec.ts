import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { CountrySelectComponent } from './country-select.component';

@Component({
  imports: [ReactiveFormsModule, CountrySelectComponent],
  template: `
    <m-country-select [codes]="['TN', 'fr', 'ma']" [formControl]="control" />
    <button id="after" style="position: fixed; right: 0; bottom: 0">After</button>
  `,
})
class HostComponent {
  readonly control = new FormControl<string | null>(null, Validators.required);
}

const trigger = () => find<HTMLButtonElement>('m-country-select .trigger');
const texts = () => findAll('[role=option]').map((option) => option.innerText.trim());

describe('CountrySelectComponent', () => {
  // The mouse stays where it is for the next files, whose components open under it
  afterEach(() => userEvent.hover(find('#after')));

  it('offers the countries asked, by name, and gives the code', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(trigger());
    await expect.poll(texts).toEqual(['France', 'Morocco', 'Tunisia']);
    await userEvent.click(byText('[role=option]', 'Tunisia'));
    expect(host.control.value).toBe('tn');
    expect(host.control.valid).toBe(true);
    await expect.poll(() => trigger().innerText).toContain('Tunisia');
  });

  it('is searched and picked with the keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    trigger().focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => document.activeElement?.tagName).toBe('INPUT');
    await userEvent.keyboard('mor');
    await expect.poll(texts).toEqual(['Morocco']);
    await userEvent.keyboard('{Enter}');
    expect(host.control.value).toBe('ma');
  });

  it('follows the value given, in capitals too, and is emptied by its button', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('FR');
    await expect.poll(() => trigger().innerText).toContain('France');
    await userEvent.click(find('.clear'));
    expect(host.control.value).toBeNull();
    await expect.poll(() => trigger().innerText).toContain('Choose a country');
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
    await expect.poll(() => texts().length).toBe(3);
    await expect.poll(accessibilityProblems).toEqual([]);
  });
});
