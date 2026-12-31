import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, render } from '../../../testing/render';
import { KnobComponent } from './knob.component';

@Component({
  imports: [ReactiveFormsModule, KnobComponent],
  template: `
    <m-knob
      ariaLabel="Volume"
      suffix="%"
      [min]="min()"
      [step]="step()"
      [readonly]="readonly()"
      [formControl]="control"
    />
    <button id="after">After</button>
  `,
})
class HostComponent {
  readonly control = new FormControl(50);
  readonly min = signal(0);
  readonly step = signal(1);
  readonly readonly = signal(false);
}

const knob = () => find('m-knob');
// From the center of the dial, in px
const point = (type: string, x: number, y: number) => {
  const box = knob().getBoundingClientRect();
  const clientX = box.left + box.width / 2 + x;
  const clientY = box.top + box.height / 2 + y;
  // 1: the mouse, the only pointer that can be captured here
  knob().dispatchEvent(
    new PointerEvent(type, { clientX, clientY, pointerId: 1, button: 0, bubbles: true }),
  );
};

describe('KnobComponent', () => {
  it('moves with the keyboard, within its limits', async () => {
    const { componentInstance: host } = await render(HostComponent);
    knob().focus();
    await userEvent.keyboard('{ArrowUp}{ArrowRight}');
    expect(host.control.value).toBe(52);
    await userEvent.keyboard('{ArrowDown}{ArrowLeft}{ArrowLeft}');
    expect(host.control.value).toBe(49);
    await userEvent.keyboard('{PageUp}');
    expect(host.control.value).toBe(59);
    await userEvent.keyboard('{PageDown}{PageDown}');
    expect(host.control.value).toBe(39);
    await userEvent.keyboard('{End}{ArrowUp}');
    expect(host.control.value).toBe(100);
    await userEvent.keyboard('{Home}{ArrowDown}');
    expect(host.control.value).toBe(0);
  });

  it('has no noise in its decimals', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.step.set(0.1);
    host.control.setValue(0.1);
    await expect.poll(() => knob().getAttribute('aria-valuenow')).toBe('0.1');
    knob().focus();
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(host.control.value).toBe(0.3);
  });

  it('follows the pointer, and stays at its end in the gap', async () => {
    const { componentInstance: host } = await render(HostComponent);
    // The page gives no pointer to capture to a scripted event
    knob().setPointerCapture = () => {};
    host.control.setValue(10);
    point('pointerdown', 0, -40);
    expect(host.control.value).toBe(50);
    point('pointermove', 40, 40);
    expect(host.control.value).toBe(100);
    // Across the gap, to the side of 0
    point('pointermove', -40, 39);
    expect(host.control.value).toBe(100);
    point('pointerup', -40, 39);
    point('pointermove', 0, -40);
    expect(host.control.value).toBe(100);
  });

  it('follows the value given, kept on the dial', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(find('m-knob text').textContent).toBe('50%');
    host.control.setValue(500);
    await expect.poll(() => knob().getAttribute('aria-valuenow')).toBe('100');
    host.min.set(20);
    host.control.reset();
    await expect.poll(() => knob().getAttribute('aria-valuenow')).toBe('20');
  });

  it('does not change when read only or disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.readonly.set(true);
    await expect.poll(() => knob().getAttribute('aria-readonly')).toBe('true');
    knob().focus();
    await userEvent.keyboard('{ArrowUp}');
    point('pointerdown', 40, 0);
    expect(host.control.value).toBe(50);
    host.readonly.set(false);
    host.control.disable();
    await expect.poll(() => knob().getAttribute('aria-disabled')).toBe('true');
    expect(knob().tabIndex).toBe(-1);
    knob().focus();
    await userEvent.keyboard('{ArrowUp}');
    point('pointerdown', 40, 0);
    expect(host.control.value).toBe(50);
  });

  it('is touched when left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    knob().focus();
    expect(host.control.touched).toBe(false);
    await userEvent.keyboard('{Tab}');
    expect(host.control.touched).toBe(true);
  });

  it('has no accessibility problem', async () => {
    await render(HostComponent);
    expect(knob().getAttribute('aria-valuetext')).toBe('50%');
    expect(await accessibilityProblems()).toEqual([]);
  });
});
