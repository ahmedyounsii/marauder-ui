import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, render } from '../../../testing/render';
import { InputMaskComponent } from './input-mask.component';

@Component({
  imports: [ReactiveFormsModule, InputMaskComponent],
  template: `
    <label for="masked">Masked</label>
    <m-input-mask
      inputId="masked"
      [mask]="mask()"
      [unmask]="unmask()"
      [readonly]="readonly()"
      [formControl]="control"
    />
    <button id="after">After</button>
  `,
})
class HostComponent {
  readonly control = new FormControl('');
  readonly mask = signal('99/99/9999');
  readonly unmask = signal(false);
  readonly readonly = signal(false);
}

const field = () => find<HTMLInputElement>('m-input-mask input');
const mask = () => find('m-input-mask');
const leave = () => userEvent.click(find('#after'));
const paste = (text: string) => {
  field().setRangeText(text, 0, field().value.length, 'end');
  field().dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }));
};

describe('InputMaskComponent', () => {
  it('writes the separators, and gives the value once complete', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(field().placeholder).toBe('__/__/____');
    await userEvent.click(field());
    await userEvent.keyboard('31a12');
    expect(field().value).toBe('31/12/____');
    expect(host.control.value).toBe('');
    await userEvent.keyboard('2026');
    expect(field().value).toBe('31/12/2026');
    expect(host.control.value).toBe('31/12/2026');
  });

  it('gives the value without its separators with unmask', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.unmask.set(true);
    await userEvent.click(field());
    await userEvent.keyboard('31122026');
    expect(host.control.value).toBe('31122026');
    host.control.setValue('01022027');
    await leave();
    await expect.poll(() => field().value).toBe('01/02/2027');
  });

  it('erases a character past its separator, the others stay in place', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(field());
    await userEvent.keyboard('3112{Backspace}');
    expect(field().value).toBe('31/1_/____');
    await userEvent.keyboard('{Backspace}{Backspace}');
    expect(field().value).toBe('3_/__/____');
    await userEvent.keyboard('0112026');
    expect(field().value).toBe('30/11/2026');
    field().setSelectionRange(0, 0);
    await userEvent.keyboard('{Delete}');
    expect(field().value).toBe('_0/11/2026');
    expect(host.control.value).toBe('');
  });

  it('reads a pasted text, with or without separators', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(field());
    paste('31/12/2026');
    expect(host.control.value).toBe('31/12/2026');
    paste('01022027');
    expect(host.control.value).toBe('01/02/2027');
  });

  it('takes letters, capitals, and an optional end', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.mask.set('AA-99?99');
    await expect.poll(() => field().placeholder).toBe('__-____');
    await userEvent.click(field());
    await userEvent.keyboard('1ab1');
    expect(host.control.value).toBe('');
    await userEvent.keyboard('2');
    expect(host.control.value).toBe('AB-12');
    await userEvent.keyboard('34');
    expect(host.control.value).toBe('AB-1234');
  });

  it('is invalid while incomplete, and red only when left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(host.control.valid).toBe(true);
    await userEvent.click(field());
    await userEvent.keyboard('31');
    expect(host.control.errors).toEqual({ mask: true });
    expect(mask().classList).not.toContain('invalid');
    await leave();
    expect(host.control.touched).toBe(true);
    await expect.poll(() => field().getAttribute('aria-invalid')).toBe('true');
    expect(mask().classList).toContain('invalid');
    await userEvent.click(field());
    await userEvent.keyboard('{Control>}a{/Control}{Backspace}');
    await leave();
    expect(host.control.valid).toBe(true);
    await expect.poll(() => field().value).toBe('');
    expect(mask().classList).not.toContain('invalid');
  });

  it('follows the value given', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('31/12/2026');
    await expect.poll(() => field().value).toBe('31/12/2026');
    host.control.reset();
    await expect.poll(() => field().value).toBe('');
  });

  it('does not change when read only or disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('31/12/2026');
    host.readonly.set(true);
    await expect.poll(() => field().readOnly).toBe(true);
    await userEvent.click(field());
    await userEvent.keyboard('{Backspace}1');
    expect(host.control.value).toBe('31/12/2026');
    host.control.disable();
    await expect.poll(() => field().disabled).toBe(true);
  });

  it('has no accessibility problem', async () => {
    await render(HostComponent);
    expect(field().getAttribute('inputmode')).toBe('numeric');
    expect(await accessibilityProblems()).toEqual([]);
  });
});
