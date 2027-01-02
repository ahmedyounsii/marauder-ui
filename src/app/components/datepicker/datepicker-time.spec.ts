import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { DatepickerComponent, type DatepickerValue } from './datepicker.component';

@Component({
  imports: [DatepickerComponent],
  template: `
    <m-datepicker
      ariaLabel="Delivery"
      locale="en-GB"
      [dataType]="dataType()"
      [showTime]="showTime()"
      [multiple]="multiple()"
      [min]="min()"
      [(value)]="value"
    />
  `,
})
class HostComponent {
  readonly dataType = signal<'date' | 'string'>('string');
  readonly showTime = signal(false);
  readonly multiple = signal(false);
  readonly min = signal<string | null>(null);
  readonly value = signal<DatepickerValue>(null);
}

const field = () => find<HTMLInputElement>('m-datepicker input');
const day = (number: number) =>
  findAll('.day:not(.outside)').find((d) => d.innerText.trim() === `${number}`)!;
const openCalendar = async () => {
  await userEvent.click(find('.toggle'));
  await expect.poll(() => findAll('.day').length).toBeGreaterThan(27);
};

describe('DatepickerComponent: time', () => {
  it('shows and reads a date with its time', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.showTime.set(true);
    host.value.set('2026-12-15T09:05');
    await expect.poll(() => field().value).toBe('15/12/2026 09:05');
    await userEvent.clear(field());
    expect(host.value()).toBe(null);
    await userEvent.type(field(), '161220261430');
    expect(field().value).toBe('16/12/2026 14:30');
    expect(host.value()).toBe('2026-12-16T14:30');
    await userEvent.clear(field());
    await userEvent.type(field(), '161220262530');
    expect(host.value()).toBe(null);
  });

  it('completes a short one when it is left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.showTime.set(true);
    await userEvent.type(field(), '1/2/2026');
    await userEvent.tab();
    await expect.poll(() => host.value()).toBe('2026-02-01T00:00');
  });

  it('gives a Date with its time', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.showTime.set(true);
    host.dataType.set('date');
    await userEvent.type(field(), '161220261430');
    expect(host.value()).toEqual(new Date(2026, 11, 16, 14, 30));
  });

  it('keeps the time of another day, and its limits', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.showTime.set(true);
    host.min.set('2026-12-10T12:00');
    host.value.set('2026-12-15T09:05');
    await openCalendar();
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.click(day(20));
    await expect.poll(() => host.value()).toBe('2026-12-20T09:05');
    // Too early on this day
    await userEvent.click(day(10));
    await expect.poll(() => host.value()).toBe('2026-12-10T12:00');
    await userEvent.fill(find('.time input'), '16:45');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => host.value()).toBe('2026-12-10T16:45');
    await userEvent.click(byText('.footer button', 'Done'));
    await expect.poll(() => findAll('.day').length).toBe(0);
  });
});

describe('DatepickerComponent: several dates', () => {
  it('adds and takes out days, in order', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.multiple.set(true);
    host.value.set(['2026-12-15']);
    await openCalendar();
    await userEvent.click(day(20));
    await userEvent.click(day(3));
    await expect.poll(() => host.value()).toEqual(['2026-12-03', '2026-12-15', '2026-12-20']);
    expect(field().value).toBe('03/12/2026, 15/12/2026, 20/12/2026');
    expect(findAll('.day.selected').length).toBe(3);
    expect(findAll('.between').length).toBe(0);
    await expect.poll(accessibilityProblems).toEqual([]);
    for (const number of [3, 15, 20]) await userEvent.click(day(number));
    await expect.poll(() => host.value()).toBe(null);
  });
});
