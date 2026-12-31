import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { PasswordComponent, passwordStrength } from './password.component';

@Component({
  imports: [ReactiveFormsModule, PasswordComponent],
  template: `
    <label for="password">Password</label>
    <m-password toggleMask inputId="password" [feedback]="feedback()" [formControl]="control" />
    <button id="after">After</button>
  `,
})
class HostComponent {
  readonly control = new FormControl('', [Validators.required, Validators.minLength(6)]);
  readonly feedback = signal(false);
}

const field = () => find<HTMLInputElement>('m-password input');
const eye = () => find<HTMLButtonElement>('m-password .toggle');

describe('PasswordComponent', () => {
  it('gives what is typed to the form, and shows its value', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(field().type).toBe('password');
    await userEvent.type(field(), 'secret');
    expect(host.control.value).toBe('secret');
    host.control.setValue('other');
    await expect.poll(() => field().value).toBe('other');
    host.control.reset();
    await expect.poll(() => field().value).toBe('');
  });

  it('shows and hides the text with the eye, by mouse and keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(field(), 'secret');
    await userEvent.click(eye());
    await expect.poll(() => field().type).toBe('text');
    expect(eye().getAttribute('aria-label')).toBe('Hide password');
    expect(eye().getAttribute('aria-pressed')).toBe('true');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => field().type).toBe('password');
    expect(eye().getAttribute('aria-label')).toBe('Show password');
    expect(host.control.value).toBe('secret');
  });

  it('tells how strong a password is', () => {
    expect(passwordStrength('')).toBe('weak');
    expect(passwordStrength('abcdefgh')).toBe('weak');
    expect(passwordStrength('Ab1')).toBe('weak');
    expect(passwordStrength('abcde1')).toBe('medium');
    expect(passwordStrength('Abcdefgh')).toBe('medium');
    expect(passwordStrength('Abcdef1')).toBe('medium');
    expect(passwordStrength('Abcdefg1')).toBe('strong');
  });

  it('shows the strength while typing', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.feedback.set(true);
    await userEvent.type(field(), 'abc');
    await expect.poll(() => find('.strength').innerText.trim()).toBe('Weak');
    expect(field().getAttribute('aria-describedby')).toBe(find('.strength').id);
    await userEvent.type(field(), 'DEF12');
    await expect.poll(() => find('.strength').innerText.trim()).toBe('Strong');
    await userEvent.clear(field());
    await expect.poll(() => findAll('.strength').length).toBe(0);
  });

  it('turns red once edited with an invalid value, and is touched when left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    const border = () => getComputedStyle(field()).borderTopColor;
    const normal = border();
    await userEvent.type(field(), 'abc');
    expect(host.control.hasError('minlength')).toBe(true);
    expect(host.control.touched).toBe(false);
    await userEvent.click(find('#after'));
    expect(host.control.touched).toBe(true);
    await expect.poll(border).not.toBe(normal);
  });

  it('is disabled by the form, with its eye', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.disable();
    await expect.poll(() => [field().disabled, eye().disabled]).toEqual([true, true]);
    host.control.enable();
    await expect.poll(() => [field().disabled, eye().disabled]).toEqual([false, false]);
  });

  it('has no accessibility problem', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.feedback.set(true);
    await userEvent.type(field(), 'secret');
    expect(await accessibilityProblems()).toEqual([]);
  });
});
