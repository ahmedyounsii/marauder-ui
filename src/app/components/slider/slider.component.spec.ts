import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, render } from '../../../testing/render';
import { SliderComponent } from './slider.component';

@Component({
  imports: [SliderComponent],
  template: `
    <m-slider
      ariaLabel="Volume"
      [min]="min()"
      [max]="max()"
      [step]="5"
      [disabled]="disabled()"
      [(value)]="value"
    />
  `,
})
class HostComponent {
  readonly min = signal(0);
  readonly max = signal(200);
  readonly disabled = signal(false);
  readonly value = signal(50);
}

const range = () => find<HTMLInputElement>('m-slider input');
const fill = () => find('m-slider').style.getPropertyValue('--m-slider-fill');

describe('SliderComponent', () => {
  it('moves with the arrows, Home and End', async () => {
    const { componentInstance: host } = await render(HostComponent);
    range().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(host.value()).toBe(55);
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(host.value()).toBe(45);
    await userEvent.keyboard('{End}');
    expect(host.value()).toBe(200);
    await userEvent.keyboard('{Home}');
    expect(host.value()).toBe(0);
  });

  it('goes where it is clicked', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(range());
    expect(host.value()).toBe(100);
    await expect.poll(fill).toBe('50%');
  });

  it('follows the value, and fills the track up to it', async () => {
    const { componentInstance: host } = await render(HostComponent);
    // Above the 100 of a native range without its max
    host.value.set(150);
    await expect.poll(() => range().value).toBe('150');
    expect(fill()).toBe('75%');
    host.min.set(100);
    await expect.poll(fill).toBe('50%');
    host.value.set(500);
    await expect.poll(fill).toBe('100%');
    host.max.set(100);
    await expect.poll(fill).toBe('0%');
  });

  it('does not move when disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.disabled.set(true);
    await expect.poll(() => range().disabled).toBe(true);
    range().focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(host.value()).toBe(50);
  });

  it('has no accessibility problem', async () => {
    await render(HostComponent);
    expect(await accessibilityProblems()).toEqual([]);
  });
});
