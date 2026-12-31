import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { CheckboxComponent } from './checkbox.component';

@Component({
  imports: [ReactiveFormsModule, CheckboxComponent],
  template: `
    <m-checkbox id="form" inputId="terms" [formControl]="control" />
    <label for="terms">Terms</label>
    <label id="wrapping">
      <m-checkbox
        id="alone"
        [indeterminate]="indeterminate()"
        [disabled]="disabled()"
        [(checked)]="checked"
      />
      All
    </label>
  `,
})
class HostComponent {
  readonly control = new FormControl(false, Validators.requiredTrue);
  readonly checked = signal(false);
  readonly indeterminate = signal(false);
  readonly disabled = signal(false);
}

const inForm = () => find<HTMLInputElement>('#form input');
const alone = () => find<HTMLInputElement>('#alone input');

describe('CheckboxComponent', () => {
  it('is ticked by a click, on it or on its label', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(inForm());
    expect(host.control.value).toBe(true);
    await expect.poll(() => findAll('#form .mi-tick').length).toBe(1);
    await userEvent.click(find('label[for=terms]'));
    expect(host.control.value).toBe(false);
    await expect.poll(() => findAll('#form .mi-tick').length).toBe(0);
    await userEvent.click(find('#wrapping'));
    expect(host.checked()).toBe(true);
  });

  it('is ticked by Space, and reached by Tab', async () => {
    const { componentInstance: host } = await render(HostComponent);
    inForm().focus();
    await userEvent.keyboard(' ');
    expect(host.control.value).toBe(true);
    expect(host.control.touched).toBe(false);
    await userEvent.keyboard('{Tab}');
    expect(host.control.touched).toBe(true);
    expect(document.activeElement).toBe(alone());
    await userEvent.keyboard(' ');
    expect(host.checked()).toBe(true);
  });

  it('follows the value given', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue(true);
    host.checked.set(true);
    await expect.poll(() => [inForm().checked, alone().checked]).toEqual([true, true]);
    host.control.reset();
    await expect.poll(() => inForm().checked).toBe(false);
  });

  it('can be required', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(host.control.invalid).toBe(true);
    await userEvent.click(inForm());
    expect(host.control.valid).toBe(true);
  });

  it('shows a dash when only some are ticked, until it is ticked', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.indeterminate.set(true);
    await expect.poll(() => alone().indeterminate).toBe(true);
    expect(findAll('#alone .dash').length).toBe(1);
    await userEvent.click(alone());
    expect(host.checked()).toBe(true);
    await expect.poll(() => findAll('#alone .dash').length).toBe(0);
    expect(alone().indeterminate).toBe(false);
  });

  it('does not change when disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.disable();
    host.disabled.set(true);
    await expect.poll(() => [inForm().disabled, alone().disabled]).toEqual([true, true]);
    find('label[for=terms]').click();
    find('#wrapping').click();
    expect(host.control.value).toBe(false);
    expect(host.checked()).toBe(false);
  });

  it('has no accessibility problem', async () => {
    await render(HostComponent);
    expect(await accessibilityProblems()).toEqual([]);
  });
});
