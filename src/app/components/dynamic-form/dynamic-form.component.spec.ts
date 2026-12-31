import { Component, signal, viewChild } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { DynamicFormComponent } from './dynamic-form.component';
import { checkFormCondition, DynamicFormValue } from './form-conditions';
import { DynamicFormField } from './form-fields';

@Component({
  imports: [DynamicFormComponent],
  template: `
    <m-dynamic-form
      ariaLabel="Customer"
      [fields]="fields()"
      [data]="data()"
      [disabled]="disabled()"
      [loading]="loading()"
      [(value)]="value"
      (formSubmit)="sent.push($event)"
    />
  `,
})
class HostComponent {
  readonly form = viewChild.required(DynamicFormComponent);
  readonly fields = signal<DynamicFormField[]>([
    { name: 'name', type: 'text', label: 'Name', required: true, hint: 'As on your card' },
    { name: 'email', type: 'email', label: 'Email' },
  ]);
  readonly data = signal<DynamicFormValue>({});
  readonly disabled = signal(false);
  readonly loading = signal(false);
  readonly value = signal<DynamicFormValue>({});
  readonly sent: DynamicFormValue[] = [];
}

const area = (name: string) => find(`[data-field="${name}"]`);
const field = (name: string) => find<HTMLInputElement>(`[data-field="${name}"] input`);
const names = () => findAll('[data-field]').map((element) => element.dataset['field']);
const error = (name: string) =>
  area(name).querySelector<HTMLElement>('.error')?.innerText.trim() ?? '';
const save = () => userEvent.click(byText('button', 'Save'));

// Shows a form with these fields
async function show(fields: DynamicFormField[], value: DynamicFormValue = {}) {
  const { componentInstance: host } = await render(HostComponent);
  host.value.set(value);
  host.fields.set(fields);
  await expect.poll(() => host.form().fields()).toBe(fields);
  return host;
}

describe('DynamicFormComponent', () => {
  it('fills the value, and sends it', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await expect.poll(host.value).toEqual({ name: '', email: '' });
    await userEvent.type(field('name'), 'Ann');
    expect(host.value()).toEqual({ name: 'Ann', email: '' });
    await userEvent.type(field('email'), 'ann@site.com');
    await save();
    expect(host.sent).toEqual([{ name: 'Ann', email: 'ann@site.com' }]);
    // Enter in a field sends it too
    await userEvent.type(field('name'), 'a{Enter}');
    expect(host.sent.length).toBe(2);
  });

  it('shows the errors and focuses the first one instead of sending', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(error('name')).toBe('');
    await userEvent.type(field('email'), 'ann');
    await save();
    expect(host.sent).toEqual([]);
    await expect.poll(() => error('name')).toBe('This field is required');
    expect(error('email')).toBe('Enter a valid email address');
    expect(document.activeElement).toBe(field('name'));
    await userEvent.type(field('name'), 'Ann');
    await expect.poll(() => error('name')).toBe('');
    expect(area('name').querySelector<HTMLElement>('.hint')?.innerText).toBe('As on your card');
  });

  it('shows an error once the field is left, not while typing', async () => {
    await render(HostComponent);
    await userEvent.type(field('email'), 'ann');
    expect(error('email')).toBe('');
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => error('email')).toBe('Enter a valid email address');
    expect(field('email').getAttribute('aria-invalid')).toBe('true');
    const help = document.getElementById(field('email').getAttribute('aria-describedby')!);
    expect(help?.innerText).toBe('Enter a valid email address');
  });

  it('checks the rules of the fields, with their messages', async () => {
    const host = await show(
      [
        { name: 'url', type: 'url' },
        { name: 'short', type: 'text', minLength: 3 },
        { name: 'code', type: 'text', pattern: '[a-z]+' },
        { name: 'terms', type: 'checkbox', label: 'Terms', required: true },
        { name: 'nick', type: 'text', required: true, messages: { required: 'Tell us' } },
        {
          name: 'again',
          type: 'text',
          validate: (value, form) => (value === form['short'] ? null : 'Not the same'),
        },
      ],
      { url: 'site.com', short: 'ab', code: 'ab1', again: 'abc' },
    );
    await save();
    await expect
      .poll(() => names().map((name) => error(name!)))
      .toEqual([
        'Enter a link that starts with http:// or https://',
        '3 characters at least',
        'This format is not valid',
        'This field is required',
        'Tell us',
        'Not the same',
      ]);
    expect(host.sent).toEqual([]);
  });

  it('hides a field: not validated, not in the value, and back with what was typed', async () => {
    const host = await show([
      { name: 'kind', type: 'radio', label: 'Kind', options: ['Person', 'Company'] },
      {
        name: 'vat',
        type: 'text',
        label: 'VAT',
        required: true,
        visible: { field: 'kind', equals: 'Company' },
      },
      { name: 'office', type: 'text', label: 'Office', visible: { field: 'vat', empty: false } },
    ]);
    await expect.poll(names).toEqual(['kind']);
    const [person, company] = findAll('[data-field=kind] input');
    await userEvent.click(company);
    await expect.poll(names).toEqual(['kind', 'vat']);
    await userEvent.type(field('vat'), 'FR1');
    // Depends on a field that depends on another one
    await expect.poll(names).toEqual(['kind', 'vat', 'office']);
    await userEvent.click(person);
    await expect.poll(names).toEqual(['kind']);
    await save();
    expect(host.sent).toEqual([{ kind: 'Person' }]);
    await userEvent.click(company);
    await expect.poll(() => host.value()['vat']).toBe('FR1');
  });

  it('follows the data in its conditions', async () => {
    const host = await show([
      { name: 'discount', type: 'number', visible: { data: 'user.role', in: ['admin'] } },
      { name: 'note', type: 'text', disabled: { data: 'locked' }, required: true },
    ]);
    await expect.poll(names).toEqual(['note']);
    host.data.set({ user: { role: 'admin' }, locked: true });
    await expect.poll(names).toEqual(['discount', 'note']);
    await expect.poll(() => field('note').disabled).toBe(true);
    // Disabled: not validated, but still in the value
    await save();
    expect(host.sent).toEqual([{ discount: null, note: '' }]);
  });

  it('drops a value that is no longer offered', async () => {
    const cities: Record<string, string[]> = { fr: ['Paris', 'Lyon'], tn: ['Tunis', 'Sfax'] };
    const host = await show(
      [
        { name: 'country', type: 'selectbutton', options: ['fr', 'tn'] },
        { name: 'city', type: 'radio', options: ({ country }) => cities[String(country)] ?? [] },
      ],
      { country: 'fr', city: 'Lyon' },
    );
    await expect.poll(() => findAll('[data-field=city] input').length).toBe(2);
    await userEvent.click(byText('[data-field=country] button', 'tn'));
    expect(host.value()).toEqual({ country: 'tn', city: null });
    await expect.poll(() => area('city').innerText).toContain('Sfax');
  });

  it('follows the value given, and keeps its keys that are no field', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.value.set({ id: 7, name: 'Bob' });
    await expect.poll(() => field('name').value).toBe('Bob');
    await userEvent.type(field('name'), 'by');
    await save();
    expect(host.sent).toEqual([{ id: 7, name: 'Bobby', email: '' }]);
  });

  it('goes back to its first value with reset()', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.value.set({ name: 'Bob' });
    await expect.poll(() => field('name').value).toBe('Bob');
    await userEvent.clear(field('name'));
    await save();
    await expect.poll(() => error('name')).toBe('This field is required');
    host.form().reset();
    await expect.poll(() => field('name').value).toBe('Bob');
    expect(error('name')).toBe('');
    expect(host.value()).toEqual({ name: 'Bob', email: '' });
  });

  it('is not sent while disabled or loading', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.value.set({ name: 'Bob' });
    host.loading.set(true);
    await expect.poll(() => host.form().loading()).toBe(true);
    host.form().submit();
    host.loading.set(false);
    host.disabled.set(true);
    await expect
      .poll(() => [field('name').disabled, field('email').disabled])
      .toEqual([true, true]);
    host.form().submit();
    expect(host.sent).toEqual([]);
  });

  it('draws every type of field, without accessibility problem', async () => {
    const options = ['One', 'Two'];
    const fields: DynamicFormField[] = [
      { name: 'text', type: 'text' },
      { name: 'textarea', type: 'textarea' },
      { name: 'password', type: 'password' },
      { name: 'number', type: 'number' },
      { name: 'mask', type: 'mask', mask: '99/99' },
      { name: 'otp', type: 'otp' },
      { name: 'phone', type: 'phone' },
      { name: 'autocomplete', type: 'autocomplete', options },
      { name: 'select', type: 'select', options },
      { name: 'radio', type: 'radio', options },
      { name: 'selectbutton', type: 'selectbutton', options },
      { name: 'country', type: 'country' },
      { name: 'currency', type: 'currency' },
      { name: 'date', type: 'date' },
      { name: 'time', type: 'time' },
      { name: 'color', type: 'color' },
      { name: 'file', type: 'file' },
      { name: 'checkbox', type: 'checkbox' },
      { name: 'switch', type: 'switch' },
      { name: 'slider', type: 'slider' },
      { name: 'knob', type: 'knob' },
      { name: 'rating', type: 'rating' },
    ];
    await show(fields.map((item) => ({ ...item, label: `Label ${item.name}` })));
    await expect.poll(names).toEqual(fields.map(({ name }) => name));
    for (const { name } of fields) {
      expect(
        area(name).querySelector('input, textarea, button, [role=slider]'),
        name,
      ).not.toBeNull();
    }
    expect(await accessibilityProblems()).toEqual([]);
  });
});

describe('checkFormCondition', () => {
  const value = { age: 20, city: 'Paris', tags: ['a'], none: null, day: '2026-12-31' };
  const check = (condition: Parameters<typeof checkFormCondition>[0]) =>
    checkFormCondition(condition, value, { user: { role: 'admin' } });

  it('compares a field or the data', () => {
    expect(check({ field: 'age', gte: 20, lt: 21 })).toBe(true);
    expect(check({ field: 'age', gt: 20 })).toBe(false);
    expect(check({ field: 'day', gt: '2026-12-30' })).toBe(true);
    // Empty: neither lower nor greater
    expect(check({ field: 'none', lte: 5 })).toBe(false);
    expect(check({ field: 'tags', contains: 'a' })).toBe(true);
    expect(check({ field: 'city', contains: 'ari' })).toBe(true);
    expect(check({ field: 'city', matches: '^P' })).toBe(true);
    expect(check({ field: 'city', notIn: ['Paris'] })).toBe(false);
    expect(check({ field: 'none', empty: true })).toBe(true);
    expect(check({ field: 'none' })).toBe(false);
    expect(check({ data: 'user.role', equals: 'admin' })).toBe(true);
    expect(check({ data: 'user.missing.key', notEquals: 'x' })).toBe(true);
  });

  it('puts rules together', () => {
    const yes = { field: 'age', equals: 20 };
    const no = { field: 'age', equals: 1 };
    expect(check({ all: [yes, no] })).toBe(false);
    expect(check({ any: [yes, no] })).toBe(true);
    expect(check({ not: no })).toBe(true);
    expect(check((form, data) => form['age'] === 20 && !!data['user'])).toBe(true);
  });
});
