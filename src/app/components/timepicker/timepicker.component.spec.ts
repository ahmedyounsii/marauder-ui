import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { HourFormat, parseTime, TimepickerComponent, toTimeValue } from './timepicker.component';

@Component({
  imports: [ReactiveFormsModule, TimepickerComponent],
  template: `
    <m-timepicker
      ariaLabel="Start"
      showClear
      [hourFormat]="hourFormat()"
      [min]="min()"
      [max]="max()"
      [formControl]="control"
    />
    <button id="after" style="position: fixed; right: 0; bottom: 0">After</button>
  `,
})
class HostComponent {
  readonly control = new FormControl<string | null>(null, Validators.required);
  readonly hourFormat = signal<HourFormat>('24');
  readonly min = signal<string | null>(null);
  readonly max = signal<string | null>(null);
}

const field = () => find<HTMLInputElement>('m-timepicker > input');
const opener = () => find<HTMLButtonElement>('m-timepicker [aria-haspopup=dialog]');
const isOpen = () => opener().getAttribute('aria-expanded') === 'true';
const parts = () => findAll<HTMLInputElement>('.time-panel input');
// The space before PM is not the usual one
const text = () => field().value.replace(/\s/g, ' ');

describe('parseTime', () => {
  it('reads the times typed', () => {
    const read = (time: string) => {
      const minutes = parseTime(time);
      return minutes === null ? null : toTimeValue(minutes);
    };
    expect(['14:30', '1430', '9', '9h05', '2:30 pm', '2pm', '12 am', '12pm'].map(read)).toEqual([
      '14:30',
      '14:30',
      '09:00',
      '09:05',
      '14:30',
      '14:00',
      '00:00',
      '12:00',
    ]);
    expect(['', '25:00', '12:60', '13 pm', 'noon'].map(read)).toEqual([
      null,
      null,
      null,
      null,
      null,
    ]);
  });
});

describe('TimepickerComponent', () => {
  // The mouse stays where it is for the next files, whose components open under it
  afterEach(() => userEvent.hover(find('#after')));

  it('gives the time typed when left, or with Enter', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(field(), '1430');
    expect(host.control.value).toBeNull();
    await userEvent.click(find('#after'));
    expect(host.control.value).toBe('14:30');
    expect(host.control.touched).toBe(true);
    await expect.poll(text).toBe('14:30');
    await userEvent.clear(field());
    await userEvent.type(field(), '16:45');
    await userEvent.keyboard('{Enter}');
    expect(host.control.value).toBe('16:45');
  });

  it('goes back to its value when the text is no time, and empties', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('14:30');
    await expect.poll(text).toBe('14:30');
    await userEvent.clear(field());
    await userEvent.type(field(), 'soon{Enter}');
    await expect.poll(text).toBe('14:30');
    expect(host.control.value).toBe('14:30');
    await userEvent.clear(field());
    await userEvent.keyboard('{Enter}');
    expect(host.control.value).toBeNull();
    expect(host.control.hasError('required')).toBe(true);
  });

  it('steps with the arrows, past midnight', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('23:55');
    await userEvent.click(field());
    await userEvent.keyboard('{ArrowUp}');
    expect(host.control.value).toBe('00:00');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(host.control.value).toBe('23:50');
  });

  it('stays between min and max', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.min.set('08:30');
    host.max.set('18:00');
    await userEvent.type(field(), '7:00{Enter}');
    expect(host.control.value).toBe('08:30');
    await userEvent.clear(field());
    await userEvent.type(field(), '20:00{Enter}');
    expect(host.control.value).toBe('18:00');
  });

  it('sets the hours and the minutes in its panel, with the keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('14:30');
    await userEvent.click(field());
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await expect.poll(isOpen).toBe(true);
    await expect.poll(() => document.activeElement).toBe(parts()[0]);
    await userEvent.keyboard('{ArrowUp}');
    expect(host.control.value).toBe('15:30');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(parts()[1]);
    await userEvent.keyboard('{ArrowUp}');
    expect(host.control.value).toBe('15:35');
    await userEvent.keyboard('{Enter}');
    await expect.poll(isOpen).toBe(false);
    await expect.poll(() => document.activeElement).toBe(field());
  });

  it('shows 12 hours, with AM and PM in the panel', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.hourFormat.set('12');
    host.control.setValue('14:30');
    await expect.poll(text).toBe('2:30 PM');
    await userEvent.click(opener());
    await expect.poll(isOpen).toBe(true);
    await userEvent.click(byText('.periods button', 'AM'));
    expect(host.control.value).toBe('02:30');
  });

  it('is emptied by its button', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('14:30');
    await expect.poll(() => findAll('[aria-label=Clear]').length).toBe(1);
    await userEvent.click(find('[aria-label=Clear]'));
    expect(host.control.value).toBeNull();
    expect(document.activeElement).toBe(field());
    await expect.poll(() => findAll('[aria-label=Clear]').length).toBe(0);
  });

  it('is disabled by the form', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.control.setValue('14:30');
    host.control.disable();
    await expect.poll(() => [field().disabled, opener().disabled]).toEqual([true, true]);
    expect(findAll('[aria-label=Clear]').length).toBe(0);
  });

  it('is accessible while open', async () => {
    await render(HostComponent);
    await userEvent.click(opener());
    await expect.poll(isOpen).toBe(true);
    await expect.poll(accessibilityProblems).toEqual([]);
  });
});
