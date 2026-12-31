import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { RadioComponent } from './radio.component';

@Component({
  imports: [ReactiveFormsModule, RadioComponent],
  template: `
    <div id="group" role="radiogroup" aria-label="Size">
      @for (size of sizes; track size) {
        <m-radio name="size" [inputId]="size" [value]="size" [formControl]="control" />
        <label [for]="size">{{ size }}</label>
      }
    </div>
    <m-radio
      id="alone"
      name="other"
      ariaLabel="Other"
      [disabled]="disabled()"
      [(checked)]="checked"
    />
  `,
})
class HostComponent {
  readonly sizes = ['small', 'medium', 'large'];
  readonly control = new FormControl<string | null>(null, Validators.required);
  readonly checked = signal(false);
  readonly disabled = signal(false);
}

const radios = () => findAll<HTMLInputElement>('#group input');
const ticked = () => radios().map((radio) => radio.checked);
const alone = () => find<HTMLInputElement>('#alone input');

describe('RadioComponent', () => {
  it('keeps one choice of the group, picked on it or on its label', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(host.control.invalid).toBe(true);
    await userEvent.click(radios()[0]);
    expect(host.control.value).toBe('small');
    expect(host.control.valid).toBe(true);
    await userEvent.click(find('label[for=large]'));
    expect(host.control.value).toBe('large');
    await expect.poll(ticked).toEqual([false, false, true]);
  });

  it('moves the choice with the arrows', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(radios()[0]);
    await userEvent.keyboard('{ArrowDown}');
    expect(host.control.value).toBe('medium');
    expect(document.activeElement).toBe(radios()[1]);
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(host.control.value).toBe('large');
    await expect.poll(ticked).toEqual([false, false, true]);
    await userEvent.keyboard('{Tab}');
    expect(host.control.touched).toBe(true);
    expect(document.activeElement).toBe(alone());
  });

  it('follows the value given', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('medium');
    await expect.poll(ticked).toEqual([false, true, false]);
    host.control.reset();
    await expect.poll(ticked).toEqual([false, false, false]);
  });

  it('works alone, with [(checked)]', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(alone());
    expect(host.checked()).toBe(true);
    host.checked.set(false);
    await expect.poll(() => alone().checked).toBe(false);
  });

  it('does not change when disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.disable();
    host.disabled.set(true);
    await expect.poll(() => radios().every((radio) => radio.disabled)).toBe(true);
    await expect.poll(() => alone().disabled).toBe(true);
    find('label[for=large]').click();
    alone().click();
    expect(host.control.value).toBeNull();
    expect(host.checked()).toBe(false);
  });

  it('has no accessibility problem', async () => {
    await render(HostComponent);
    expect(await accessibilityProblems()).toEqual([]);
  });
});
