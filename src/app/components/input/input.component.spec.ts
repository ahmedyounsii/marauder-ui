import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { InputComponent } from './input.component';

@Component({
  imports: [ReactiveFormsModule, InputComponent],
  template: `
    <label for="email">Email</label>
    <m-input id="form" type="email" inputId="email" [formControl]="control" />
    <m-input
      id="alone"
      ariaLabel="Name"
      icon="mi mi-mail"
      maxlength="5"
      describedBy="help"
      [readonly]="readonly()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [(value)]="name"
    />
    <p id="help">Help</p>
  `,
})
class HostComponent {
  readonly control = new FormControl('', [Validators.required, Validators.email]);
  readonly name = signal('');
  readonly readonly = signal(false);
  readonly disabled = signal(false);
  readonly invalid = signal(false);
}

const inForm = () => find<HTMLInputElement>('#form input');
const alone = () => find<HTMLInputElement>('#alone input');
const border = (input: HTMLElement) => getComputedStyle(input).borderTopColor;

describe('InputComponent', () => {
  it('gives what is typed to the form, and shows its value', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(inForm(), 'ann@site.com');
    expect(host.control.value).toBe('ann@site.com');
    host.control.setValue('bob@site.com');
    await expect.poll(() => inForm().value).toBe('bob@site.com');
    host.control.reset();
    await expect.poll(() => inForm().value).toBe('');
  });

  it('works alone, with [(value)]', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.name.set('Ann');
    await expect.poll(() => alone().value).toBe('Ann');
    await userEvent.type(alone(), 'abel');
    // Stopped by maxlength
    expect(host.name()).toBe('Annab');
  });

  it('is disabled by the form or by its input', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.disable();
    host.disabled.set(true);
    await expect.poll(() => [inForm().disabled, alone().disabled]).toEqual([true, true]);
    host.control.enable();
    host.disabled.set(false);
    await expect.poll(() => [inForm().disabled, alone().disabled]).toEqual([false, false]);
  });

  it('does not change when read only', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.name.set('Ann');
    host.readonly.set(true);
    await expect.poll(() => alone().readOnly).toBe(true);
    await userEvent.click(alone());
    await userEvent.keyboard('x{Backspace}');
    expect(host.name()).toBe('Ann');
  });

  it('turns red once edited with an invalid value, not before', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(host.control.invalid).toBe(true);
    const normal = border(inForm());
    expect(normal).toBe(border(alone()));
    await userEvent.type(inForm(), 'ann');
    await userEvent.click(alone());
    expect(host.control.hasError('email')).toBe(true);
    await expect.poll(() => border(inForm())).not.toBe(normal);
    await userEvent.type(inForm(), '@site.com');
    await userEvent.click(alone());
    expect(host.control.valid).toBe(true);
    await expect.poll(() => border(inForm())).toBe(normal);
  });

  it('is touched when left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(inForm());
    expect(host.control.touched).toBe(false);
    await userEvent.keyboard('{Tab}');
    expect(host.control.touched).toBe(true);
    expect(document.activeElement).toBe(alone());
  });

  it('is accessible', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(alone().getAttribute('aria-describedby')).toBe('help');
    expect(alone().hasAttribute('aria-invalid')).toBe(false);
    host.invalid.set(true);
    await expect.poll(() => alone().getAttribute('aria-invalid')).toBe('true');
    expect(findAll('#alone i[aria-hidden=true]').length).toBe(1);
    await userEvent.click(find('label'));
    expect(document.activeElement).toBe(inForm());
    expect(await accessibilityProblems()).toEqual([]);
  });
});
