import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { PhoneInputComponent } from './phone-input.component';

@Component({
  imports: [ReactiveFormsModule, PhoneInputComponent],
  template: `
    <m-phone-input [codes]="['tn', 'fr', 'us']" [(country)]="country" [formControl]="control" />
    <button id="after" style="position: fixed; right: 0; bottom: 0">After</button>
  `,
})
class HostComponent {
  readonly control = new FormControl<string | null>(null);
  readonly country = signal('tn');
}

const field = () => find<HTMLInputElement>('m-phone-input input[type=tel]');
const trigger = () => find<HTMLButtonElement>('m-phone-input .trigger');
const paste = (text: string) => {
  field().setRangeText(text, 0, field().value.length, 'end');
  field().dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }));
};

describe('PhoneInputComponent', () => {
  // The mouse stays where it is for the next files, whose components open under it
  afterEach(() => userEvent.hover(find('#after')));

  it('writes the number with the mask of the country', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(field().placeholder).toBe('20 123 456');
    await userEvent.click(field());
    await userEvent.keyboard('20a123');
    expect(field().value).toBe('20 123 ___');
    expect(host.control.hasError('phone')).toBe(true);
    await userEvent.keyboard('456');
    expect(field().value).toBe('20 123 456');
    expect(host.control.value).toBe('+21620123456');
    expect(host.control.valid).toBe(true);
  });

  it('picks the country of a pasted number', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(field());
    paste('+33 6 12 34 56 78');
    expect(host.country()).toBe('fr');
    expect(host.control.value).toBe('+33612345678');
    expect(field().value).toBe('6 12 34 56 78');
    // With the 0 written inside the country
    paste('06 98 76 54 32');
    expect(host.control.value).toBe('+33698765432');
  });

  it('starts a new number when another country is picked', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('+21620123456');
    await expect.poll(() => field().value).toBe('20 123 456');
    await userEvent.click(trigger());
    await expect.poll(() => findAll('[role=option]').length).toBe(3);
    await userEvent.click(byText('[role=option]', '+33'));
    expect(host.country()).toBe('fr');
    expect(host.control.value).toBeNull();
    await expect.poll(() => document.activeElement).toBe(field());
  });

  it('turns red when left incomplete, not while typing', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(field());
    await userEvent.keyboard('201');
    expect(find('m-phone-input').classList).not.toContain('invalid');
    await userEvent.click(find('#after'));
    expect(host.control.touched).toBe(true);
    await expect.poll(() => field().getAttribute('aria-invalid')).toBe('true');
    expect(find('m-phone-input').classList).toContain('invalid');
  });

  it('follows the value given', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('+33612345678');
    await expect.poll(() => field().value).toBe('6 12 34 56 78');
    expect(host.country()).toBe('fr');
    host.control.reset();
    await expect.poll(() => field().value).toBe('');
    expect(host.control.valid).toBe(true);
  });

  it('is disabled by the form, with its countries', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.disable();
    await expect.poll(() => [field().disabled, trigger().disabled]).toEqual([true, true]);
    host.control.enable();
    await expect.poll(() => [field().disabled, trigger().disabled]).toEqual([false, false]);
  });

  it('has no accessibility problem', async () => {
    await render(HostComponent);
    expect(field().getAttribute('aria-label')).toBe('Phone');
    expect(await accessibilityProblems()).toEqual([]);
  });
});
