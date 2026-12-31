import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { ColorPickerComponent } from './color-picker.component';
import { parseColor, toHexColor } from './colors';

@Component({
  imports: [FormsModule, ColorPickerComponent],
  template: `
    <m-color-picker
      showClear
      [alpha]="alpha()"
      [presets]="presets"
      [disabled]="disabled()"
      [(ngModel)]="value"
    />
    <button id="after" style="position: fixed; right: 0; bottom: 0">After</button>
  `,
})
class HostComponent {
  readonly presets = ['#ff0000', { label: 'Lime', value: '#0f0' }, 'not a color'];
  readonly alpha = signal(false);
  readonly disabled = signal(false);
  readonly value = signal<string | null>('#1e90ff');
}

const field = () => find<HTMLInputElement>('input[type=text]');
const isOpen = () => find('.swatch-button').getAttribute('aria-expanded') === 'true';
const setRange = (selector: string, value: number) => {
  const range = find<HTMLInputElement>(selector);
  range.value = String(value);
  range.dispatchEvent(new Event('input', { bubbles: true }));
};
const open = async () => {
  await userEvent.click(find('.swatch-button'));
  await expect.poll(() => document.activeElement?.className).toBe('area');
};

describe('colors', () => {
  it('reads the usual ways to write a color', () => {
    const hex = (text: string) => {
      const color = parseColor(text);
      return color && toHexColor(color);
    };
    expect(hex('#1E90FF')).toBe('#1e90ff');
    expect(hex(' abc ')).toBe('#aabbcc');
    expect(hex('#1e90ff80')).toBe('#1e90ff80');
    expect(hex('#1e90ffff')).toBe('#1e90ff');
    expect(hex('rgb(30, 144, 255)')).toBe('#1e90ff');
    expect(hex('rgb(30 144 255 / 50%)')).toBe('#1e90ff80');
    for (const text of ['', '#12', '#12345', 'blue', 'rgb(300, 0, 0)'])
      expect(hex(text)).toBeNull();
  });

  it('gives back every color it reads', () => {
    for (let n = 0; n <= 0xffffff; n += 4099) {
      const text = `#${n.toString(16).padStart(6, '0')}`;
      expect(toHexColor(parseColor(text)!)).toBe(text);
    }
  });
});

describe('ColorPickerComponent', () => {
  // The mouse stays where it is for the next files, whose components open under it
  afterEach(() => userEvent.hover(find('#after')));

  it('reads the color typed, and goes back to the value when it is none', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.fill(field(), 'rgb(255, 0, 0)');
    await userEvent.keyboard('{Enter}');
    expect(host.value()).toBe('#ff0000');
    await userEvent.fill(field(), 'nothing');
    await userEvent.click(find('#after'));
    expect(host.value()).toBe('#ff0000');
    await expect.poll(() => field().value).toBe('#ff0000');
    await userEvent.fill(field(), '');
    await userEvent.click(find('#after'));
    expect(host.value()).toBeNull();
  });

  it('picks in the square with the mouse', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.value.set('#ff0000');
    await expect.poll(() => field().value).toBe('#ff0000');
    await open();
    const { width } = find('.area').getBoundingClientRect();
    await userEvent.click(find('.area'), { position: { x: width - 1, y: 1 } });
    expect(parseColor(host.value())!.s).toBeGreaterThan(97);
    await userEvent.click(find('.area'), { position: { x: 1, y: 1 } });
    expect(parseColor(host.value())!.s).toBeLessThan(3);
    expect(isOpen()).toBe(true);
  });

  it('is used with the keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.value.set('#ff0000');
    await expect.poll(() => field().value).toBe('#ff0000');
    field().focus();
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await expect.poll(() => document.activeElement?.className).toBe('area');
    await userEvent.keyboard('{Home}');
    expect(host.value()).toBe('#ffffff');
    await userEvent.keyboard('{End}{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
    expect(host.value()).toBe('#cc0000');
    await userEvent.keyboard('{Enter}');
    await expect.poll(isOpen).toBe(false);
    expect(document.activeElement).toBe(find('.swatch-button'));
  });

  it('keeps the hue of a grey', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.value.set('#ffffff');
    await expect.poll(() => field().value).toBe('#ffffff');
    await open();
    setRange('.hue', 240);
    expect(host.value()).toBe('#ffffff');
    await userEvent.keyboard('{End}');
    expect(host.value()).toBe('#0000ff');
  });

  it('gives the opacity only with alpha', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await open();
    expect(findAll('.opacity').length).toBe(0);
    host.alpha.set(true);
    await expect.poll(() => findAll('.opacity').length).toBe(1);
    setRange('.opacity', 50);
    expect(host.value()).toBe('#1e90ff80');
    setRange('.opacity', 100);
    expect(host.value()).toBe('#1e90ff');
  });

  it('picks a preset', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await open();
    expect(findAll('.preset').map((preset) => preset.ariaLabel)).toEqual(['#ff0000', 'Lime']);
    find('.preset').focus();
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(host.value()).toBe('#00ff00');
    await expect.poll(() => findAll('.preset')[1].ariaPressed).toBe('true');
  });

  it('is cleared by its button', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(find('.clear'));
    expect(host.value()).toBeNull();
    await expect.poll(() => findAll('.clear').length).toBe(0);
  });

  it('closes with Escape, and does not open while disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await open();
    await userEvent.keyboard('{Escape}');
    await expect.poll(isOpen).toBe(false);
    expect(document.activeElement).toBe(find('.swatch-button'));
    host.disabled.set(true);
    await expect.poll(() => field().disabled).toBe(true);
    find('.swatch-button').click();
    expect(isOpen()).toBe(false);
  });

  it('is accessible while open', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.alpha.set(true);
    await open();
    expect(await accessibilityProblems()).toEqual([]);
  });
});
