import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { InputNumberComponent } from './input-number.component';

@Component({
  imports: [ReactiveFormsModule, InputNumberComponent],
  template: `
    <label for="price">Price</label>
    <m-input-number
      inputId="price"
      [min]="min()"
      [max]="max()"
      [step]="step()"
      [minFractionDigits]="minFractionDigits()"
      [maxFractionDigits]="2"
      [minIntegerDigits]="minIntegerDigits()"
      [prefix]="prefix()"
      [locale]="locale()"
      [loop]="loop()"
      [strictMax]="strictMax()"
      [showArrows]="showArrows()"
      [formControl]="control"
    />
    <button id="after">After</button>
  `,
})
class HostComponent {
  readonly control = new FormControl<number | null>(null, Validators.required);
  readonly min = signal<number | undefined>(undefined);
  readonly max = signal<number | undefined>(undefined);
  readonly step = signal(1);
  readonly minFractionDigits = signal<number | undefined>(undefined);
  readonly minIntegerDigits = signal(1);
  readonly prefix = signal('');
  readonly locale = signal('en-US');
  readonly loop = signal(false);
  readonly strictMax = signal(false);
  readonly showArrows = signal(false);
}

const field = () => find<HTMLInputElement>('m-input-number input');
const arrows = () => findAll<HTMLButtonElement>('.arrows button');
const leave = () => userEvent.click(find('#after'));

describe('InputNumberComponent', () => {
  it('gives a number, plain while editing and formatted when left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.prefix.set('$');
    host.minFractionDigits.set(2);
    await userEvent.type(field(), '1234.5');
    expect(host.control.value).toBe(1234.5);
    expect(field().value).toBe('1234.5');
    await leave();
    expect(field().value).toBe('$1,234.50');
    expect(host.control.touched).toBe(true);
    await userEvent.click(field());
    expect(field().value).toBe('1234.5');
  });

  it('only keeps what makes a number', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(field(), '-1a2,3.456');
    expect(field().value).toBe('-12.34');
    expect(host.control.value).toBe(-12.34);
    host.min.set(0);
    await userEvent.clear(field());
    await userEvent.type(field(), '-5');
    expect(host.control.value).toBe(5);
  });

  it('is null when empty', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(field(), '5');
    expect(host.control.valid).toBe(true);
    await userEvent.clear(field());
    expect(host.control.value).toBeNull();
    expect(host.control.hasError('required')).toBe(true);
    await leave();
    expect(field().value).toBe('');
  });

  it('goes back between min and max when left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.min.set(10);
    host.max.set(20);
    await userEvent.type(field(), '99');
    expect(host.control.value).toBe(99);
    await leave();
    expect(host.control.value).toBe(20);
    await userEvent.clear(field());
    await userEvent.type(field(), '1');
    await leave();
    expect(host.control.value).toBe(10);
    expect(field().value).toBe('10');
  });

  it('cannot be typed over max with strictMax', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.max.set(59);
    host.strictMax.set(true);
    host.minIntegerDigits.set(2);
    await userEvent.type(field(), '99');
    expect(host.control.value).toBe(59);
    await userEvent.clear(field());
    await userEvent.type(field(), '7');
    await leave();
    expect(field().value).toBe('07');
  });

  it('steps with the arrows and Page Up / Down, within the limits', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.min.set(0);
    host.max.set(3);
    host.step.set(0.1);
    await userEvent.click(field());
    await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    // Not 0.30000000000000004
    expect(host.control.value).toBe(0.3);
    await userEvent.keyboard('{PageUp}');
    expect(host.control.value).toBe(1.3);
    await userEvent.keyboard('{PageUp}{PageUp}');
    expect(host.control.value).toBe(3);
    await userEvent.keyboard('{ArrowDown}');
    expect(host.control.value).toBe(2.9);
    await userEvent.keyboard('{PageDown}{PageDown}{PageDown}');
    expect(host.control.value).toBe(0);
  });

  it('goes on from the other end with loop', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.min.set(0);
    host.max.set(59);
    host.step.set(5);
    host.loop.set(true);
    host.control.setValue(55);
    await userEvent.click(field());
    await userEvent.keyboard('{ArrowUp}');
    expect(host.control.value).toBe(0);
    await userEvent.keyboard('{ArrowDown}');
    expect(host.control.value).toBe(55);
  });

  it('steps with its buttons, one by one or held', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.showArrows.set(true);
    host.max.set(4);
    await expect.poll(() => arrows().length).toBe(2);
    await userEvent.click(arrows()[0]);
    expect(host.control.value).toBe(1);
    await userEvent.click(arrows()[1]);
    expect(host.control.value).toBe(0);
    arrows()[0].dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
    // Stops at max
    await expect.poll(() => host.control.value, { timeout: 3000 }).toBe(4);
    await expect.poll(() => arrows()[0].disabled).toBe(true);
    arrows()[0].dispatchEvent(new PointerEvent('pointerup', { button: 0, bubbles: true }));
    expect(host.control.touched).toBe(true);
  });

  it('follows the value and the format given', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue(1234.5);
    await expect.poll(() => field().value).toBe('1,234.5');
    host.locale.set('de-DE');
    await expect.poll(() => field().value).toBe('1.234,5');
    host.control.reset();
    await expect.poll(() => field().value).toBe('');
  });

  it('does not change when disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.showArrows.set(true);
    host.control.disable();
    await expect.poll(() => field().disabled).toBe(true);
    await expect.poll(() => arrows().map((arrow) => arrow.disabled)).toEqual([true, true]);
  });

  it('is accessible', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.min.set(0);
    host.max.set(9000);
    host.prefix.set('$');
    host.showArrows.set(true);
    host.control.setValue(1500);
    await expect.poll(() => field().getAttribute('aria-valuenow')).toBe('1500');
    expect(field().getAttribute('aria-valuetext')).toBe('$1,500');
    expect(field().getAttribute('aria-valuemin')).toBe('0');
    expect(field().getAttribute('aria-valuemax')).toBe('9000');
    expect(await accessibilityProblems()).toEqual([]);
  });
});
