import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { InputOtpComponent, type OtpCharacters } from './input-otp.component';

@Component({
  imports: [FormsModule, InputOtpComponent],
  template: `
    <m-input-otp
      inputId="code"
      [length]="length()"
      [characters]="characters()"
      [masked]="masked()"
      [readonly]="readonly()"
      [disabled]="disabled()"
      [(ngModel)]="value"
      (completed)="completed.push($event)"
    />
    <button id="after" style="position: fixed; right: 0; bottom: 0">After</button>
  `,
})
class HostComponent {
  readonly length = signal(4);
  readonly characters = signal<OtpCharacters>('digits');
  readonly masked = signal(false);
  readonly readonly = signal(false);
  readonly disabled = signal(false);
  readonly value = signal('');
  readonly completed: string[] = [];
}

const cells = () => findAll<HTMLInputElement>('m-input-otp input');
const texts = () => cells().map((cell) => cell.value);
const current = () => cells().indexOf(document.activeElement as HTMLInputElement);
const otp = () => find('m-input-otp');
const paste = (index: number, text: string) => {
  const clipboardData = new DataTransfer();
  clipboardData.setData('text', text);
  const event = new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true });
  cells()[index].dispatchEvent(event);
};

describe('InputOtpComponent', () => {
  // The mouse stays where it is for the next files, whose components open under it
  afterEach(() => userEvent.hover(find('#after')));

  it('goes from cell to cell, and gives the value once complete', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(cells()[0]);
    await userEvent.keyboard('12a3');
    expect(texts()).toEqual(['1', '2', '3', '']);
    expect(current()).toBe(3);
    expect(host.value()).toBe('');
    expect(host.completed).toEqual([]);
    await userEvent.keyboard('4');
    expect(host.value()).toBe('1234');
    expect(host.completed).toEqual(['1234']);
  });

  it('replaces the character of a filled cell, even with the caret next to it', async () => {
    const { componentInstance: host } = await render(HostComponent);
    paste(0, '1234');
    await userEvent.click(cells()[1]);
    await userEvent.keyboard('9');
    expect(host.value()).toBe('1934');
    expect(current()).toBe(2);
    cells()[2].setSelectionRange(1, 1);
    await userEvent.keyboard('8');
    expect(host.value()).toBe('1984');
    cells()[0].focus();
    cells()[0].setSelectionRange(0, 0);
    await userEvent.keyboard('7');
    expect(host.value()).toBe('7984');
  });

  it('clears with Backspace, then the cell before, and with Delete', async () => {
    const { componentInstance: host } = await render(HostComponent);
    paste(0, '1234');
    expect(current()).toBe(3);
    await userEvent.keyboard('{Backspace}');
    expect(texts()).toEqual(['1', '2', '3', '']);
    expect(host.value()).toBe('');
    await userEvent.keyboard('{Backspace}');
    expect(texts()).toEqual(['1', '2', '', '']);
    expect(current()).toBe(2);
    await userEvent.click(cells()[0]);
    await userEvent.keyboard('{Delete}');
    expect(texts()).toEqual(['', '2', '', '']);
  });

  it('spreads a pasted code, without its separators', async () => {
    const { componentInstance: host } = await render(HostComponent);
    paste(2, '12-34 56');
    expect(host.value()).toBe('1234');
    paste(1, '98');
    expect(host.value()).toBe('1984');
    expect(current()).toBe(3);
    paste(0, 'none');
    expect(host.value()).toBe('1984');
  });

  it('spreads the code suggested by a phone in the first cell', async () => {
    const { componentInstance: host } = await render(HostComponent);
    cells()[0].value = '1234';
    cells()[0].dispatchEvent(new Event('input', { bubbles: true }));
    expect(texts()).toEqual(['1', '2', '3', '4']);
    expect(host.completed).toEqual(['1234']);
  });

  it('moves with the arrows, Home and End', async () => {
    await render(HostComponent);
    await userEvent.click(cells()[0]);
    await userEvent.keyboard('{ArrowRight}');
    expect(current()).toBe(1);
    await userEvent.keyboard('{End}');
    expect(current()).toBe(3);
    await userEvent.keyboard('{ArrowLeft}');
    expect(current()).toBe(2);
    await userEvent.keyboard('{Home}');
    expect(current()).toBe(0);
  });

  it('is invalid when left incomplete, not while typing', async () => {
    await render(HostComponent);
    await userEvent.click(cells()[0]);
    await userEvent.keyboard('12');
    expect(otp().classList).toContain('ng-invalid');
    expect(otp().classList).not.toContain('invalid');
    await userEvent.click(find('#after'));
    await expect.poll(() => otp().className).toMatch(/(^| )invalid/);
    expect(cells()[0].getAttribute('aria-invalid')).toBe('true');
    paste(0, '1234');
    await expect.poll(() => otp().className).not.toMatch(/invalid/);
  });

  it('follows the value, the length and the characters given', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.value.set('1234');
    await expect.poll(texts).toEqual(['1', '2', '3', '4']);
    expect(host.completed).toEqual([]);
    host.value.set('');
    await expect.poll(texts).toEqual(['', '', '', '']);
    host.length.set(3);
    host.characters.set('alphanumeric');
    await expect.poll(texts).toEqual(['', '', '']);
    paste(0, 'a1B');
    expect(host.value()).toBe('a1B');
  });

  it('does not change when read only or disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    paste(0, '1234');
    host.readonly.set(true);
    await expect.poll(() => cells()[0].readOnly).toBe(true);
    await userEvent.click(cells()[1]);
    await userEvent.keyboard('9{Backspace}');
    paste(0, '5678');
    expect(host.value()).toBe('1234');
    host.disabled.set(true);
    await expect.poll(() => cells().every((cell) => cell.disabled)).toBe(true);
  });

  it('shows a dot in the filled cells only when masked', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.masked.set(true);
    await expect.poll(() => cells()[0].type).toBe('password');
    paste(0, '12');
    const dots = () =>
      cells().map((cell) => getComputedStyle(cell).backgroundImage.includes('gradient'));
    await expect.poll(dots).toEqual([true, true, false, false]);
    host.masked.set(false);
    await expect.poll(dots).toEqual([false, false, false, false]);
  });

  it('has no accessibility problem', async () => {
    await render(HostComponent);
    expect(otp().getAttribute('aria-label')).toBe('Verification code');
    expect(cells()[1].getAttribute('aria-label')).toBe('Character 2 of 4');
    expect(cells()[0].id).toBe('code');
    expect(await accessibilityProblems()).toEqual([]);
  });
});
