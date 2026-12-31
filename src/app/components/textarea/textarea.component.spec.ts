import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, render } from '../../../testing/render';
import { TextareaComponent } from './textarea.component';

@Component({
  imports: [ReactiveFormsModule, TextareaComponent],
  template: `
    <label for="note">Note</label>
    <m-textarea
      inputId="note"
      [rows]="4"
      [readonly]="readonly()"
      [invalid]="invalid()"
      [formControl]="control"
    />
    <button id="after">After</button>
  `,
})
class HostComponent {
  readonly control = new FormControl('', [Validators.required, Validators.minLength(5)]);
  readonly readonly = signal(false);
  readonly invalid = signal(false);
}

const area = () => find<HTMLTextAreaElement>('m-textarea textarea');

describe('TextareaComponent', () => {
  it('gives several lines to the form, and shows its value', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(area().rows).toBe(4);
    await userEvent.click(area());
    await userEvent.keyboard('One{Enter}Two');
    expect(host.control.value).toBe('One\nTwo');
    host.control.setValue('Three');
    await expect.poll(() => area().value).toBe('Three');
    host.control.reset();
    await expect.poll(() => area().value).toBe('');
  });

  it('does not change when read only or disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('Hello');
    host.readonly.set(true);
    await expect.poll(() => area().readOnly).toBe(true);
    await userEvent.click(area());
    await userEvent.keyboard('x{Backspace}');
    expect(host.control.value).toBe('Hello');
    host.control.disable();
    await expect.poll(() => area().disabled).toBe(true);
    host.control.enable();
    await expect.poll(() => area().disabled).toBe(false);
  });

  it('turns red once edited with an invalid value, and is touched when left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    const border = () => getComputedStyle(area()).borderTopColor;
    const normal = border();
    await userEvent.type(area(), 'abc');
    expect(host.control.hasError('minlength')).toBe(true);
    expect(host.control.touched).toBe(false);
    await userEvent.click(find('#after'));
    expect(host.control.touched).toBe(true);
    await expect.poll(border).not.toBe(normal);
    await userEvent.type(area(), 'def');
    await userEvent.click(find('#after'));
    await expect.poll(border).toBe(normal);
  });

  it('is accessible', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.invalid.set(true);
    await expect.poll(() => area().getAttribute('aria-invalid')).toBe('true');
    await userEvent.click(find('label'));
    expect(document.activeElement).toBe(area());
    expect(await accessibilityProblems()).toEqual([]);
  });
});
