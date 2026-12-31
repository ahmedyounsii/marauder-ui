import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, render } from '../../../testing/render';
import { ToggleSwitchComponent } from './toggleswitch.component';

@Component({
  imports: [ReactiveFormsModule, ToggleSwitchComponent],
  template: `
    <m-toggleswitch id="form" ariaLabel="Emails" [formControl]="control" />
    <label>
      <m-toggleswitch id="alone" [disabled]="disabled()" [(checked)]="checked" />
      Dark mode
    </label>
  `,
})
class HostComponent {
  readonly control = new FormControl(false, Validators.requiredTrue);
  readonly checked = signal(false);
  readonly disabled = signal(false);
}

const inForm = () => find<HTMLInputElement>('#form input');
const alone = () => find<HTMLInputElement>('#alone input');

describe('ToggleSwitchComponent', () => {
  it('is turned on and off by a click, on it or on its label', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(inForm());
    expect(host.control.value).toBe(true);
    expect(host.control.valid).toBe(true);
    await userEvent.click(inForm());
    expect(host.control.value).toBe(false);
    expect(host.control.valid).toBe(false);
    await userEvent.click(find('label'));
    expect(host.checked()).toBe(true);
  });

  it('is turned on by Space, and touched when left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    inForm().focus();
    await userEvent.keyboard(' ');
    expect(host.control.value).toBe(true);
    expect(host.control.touched).toBe(false);
    await userEvent.keyboard('{Tab}');
    expect(host.control.touched).toBe(true);
    expect(document.activeElement).toBe(alone());
  });

  it('follows the value given', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue(true);
    host.checked.set(true);
    await expect.poll(() => [inForm().checked, alone().checked]).toEqual([true, true]);
    host.control.reset();
    await expect.poll(() => inForm().checked).toBe(false);
  });

  it('does not change when disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.disable();
    host.disabled.set(true);
    await expect.poll(() => [inForm().disabled, alone().disabled]).toEqual([true, true]);
    inForm().click();
    find('label').click();
    expect(host.control.value).toBe(false);
    expect(host.checked()).toBe(false);
  });

  it('is a switch for the screen readers', async () => {
    await render(HostComponent);
    expect(inForm().getAttribute('role')).toBe('switch');
    expect(inForm().getAttribute('aria-label')).toBe('Emails');
    expect(await accessibilityProblems()).toEqual([]);
  });
});
