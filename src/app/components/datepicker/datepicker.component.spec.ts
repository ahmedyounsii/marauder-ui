import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, focused, render } from '../../../testing/render';
import { DatepickerComponent, type DatepickerValue } from './datepicker.component';

@Component({
  imports: [DatepickerComponent],
  template: `
    <m-datepicker
      ariaLabel="Delivery"
      dataType="string"
      locale="en-GB"
      [range]="range()"
      [min]="min()"
      [max]="max()"
      [(value)]="value"
    />
  `,
})
class HostComponent {
  readonly range = signal(false);
  readonly min = signal<string | null>(null);
  readonly max = signal<string | null>(null);
  readonly value = signal<DatepickerValue>('2026-12-15');
}

const field = () => find<HTMLInputElement>('m-datepicker input');
const day = (number: number) => {
  const element = findAll('.day:not(.outside)').find((d) => d.innerText.trim() === `${number}`);
  if (!element) throw new Error(`No day ${number}`);
  return element;
};
const openCalendar = async () => {
  await userEvent.click(find('.toggle'));
  await expect.poll(() => findAll('.day').length).toBeGreaterThan(27);
};

describe('DatepickerComponent', () => {
  it('shows its value the way of its locale', async () => {
    await render(HostComponent);
    expect(field().value).toBe('15/12/2026');
  });

  it('reads a date typed without separators', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.clear(field());
    await userEvent.type(field(), '29022028');
    expect(field().value).toBe('29/02/2028');
    expect(host.value()).toBe('2028-02-29');
  });

  it('has no value for a date that does not exist', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.clear(field());
    await userEvent.type(field(), '30022026');
    expect(host.value()).toBeNull();
  });

  it('picks a day in the calendar', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await openCalendar();
    await userEvent.click(day(20));
    expect(host.value()).toBe('2026-12-20');
    await expect.poll(() => findAll('.day').length).toBe(0);
  });

  it('moves in the calendar with the arrows', async () => {
    const { componentInstance: host } = await render(HostComponent);
    field().focus();
    await userEvent.keyboard('{ArrowDown}');
    // The focus moves once the calendar is drawn again
    await expect.poll(focused).toBe('15');
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(focused).toBe('16');
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(focused).toBe('23');
    await userEvent.keyboard('{Enter}');
    expect(host.value()).toBe('2026-12-23');
  });

  it('refuses the days out of its limits', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.min.set('2026-12-10');
    host.max.set('2026-12-20');
    await openCalendar();
    expect(day(9).getAttribute('aria-disabled')).toBe('true');
    expect(day(10).getAttribute('aria-disabled')).toBeNull();
    day(21).click();
    expect(host.value()).toBe('2026-12-15');
  });

  it('picks a range, and starts it again with an earlier day', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.value.set(null);
    host.range.set(true);
    await openCalendar();
    await userEvent.click(day(20));
    expect(host.value()).toBeNull();
    await userEvent.click(day(12));
    expect(host.value()).toBeNull();
    await userEvent.click(day(18));
    const [first, last] = host.value() as string[];
    expect([first.slice(-2), last.slice(-2)]).toEqual(['12', '18']);
  });

  it('is accessible while open', async () => {
    await render(HostComponent);
    await openCalendar();
    await expect.poll(accessibilityProblems).toEqual([]);
  });
});
