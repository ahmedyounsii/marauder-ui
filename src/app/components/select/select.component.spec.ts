import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import {
  accessibilityProblems,
  byText,
  find,
  findAll,
  focused,
  render,
} from '../../../testing/render';
import { SelectComponent } from './select.component';

@Component({
  imports: [FormsModule, SelectComponent],
  template: `
    <m-select
      ariaLabel="Country"
      optionLabel="name"
      optionValue="code"
      [options]="options"
      [multiple]="multiple()"
      [filter]="filter()"
      [showClear]="showClear()"
      [disabled]="disabled()"
      [(ngModel)]="value"
    />
  `,
})
class HostComponent {
  readonly options = [
    { code: 'dz', name: 'Algérie' },
    { code: 'fr', name: 'France' },
    { code: 'fi', name: 'Finlande' },
    { code: 'tn', name: 'Tunisie' },
  ];
  readonly multiple = signal(false);
  readonly filter = signal(false);
  readonly showClear = signal(false);
  readonly disabled = signal(false);
  readonly value = signal<unknown>(null);
}

const texts = () => findAll('[role=option]').map((option) => option.innerText.trim());
const isOpen = () => find('.trigger').getAttribute('aria-expanded') === 'true';

describe('SelectComponent', () => {
  it('picks an option with the mouse', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(find('.trigger'));
    expect(texts()).toEqual(['Algérie', 'France', 'Finlande', 'Tunisie']);
    await userEvent.click(byText('[role=option]', 'France'));
    expect(host.value()).toBe('fr');
    await expect.poll(isOpen).toBe(false);
    expect(focused()).toBe('France');
  });

  it('picks an option with the keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    find('.trigger').focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(host.value()).toBe('fr');
    await userEvent.keyboard('{Enter}{End}{Enter}');
    expect(host.value()).toBe('tn');
  });

  it('jumps to the letters typed while closed', async () => {
    const { componentInstance: host } = await render(HostComponent);
    find('.trigger').focus();
    await userEvent.keyboard('fi');
    expect(host.value()).toBe('fi');
  });

  it('filters without accents', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.filter.set(true);
    await userEvent.click(find('.trigger'));
    await expect.poll(() => document.activeElement?.tagName).toBe('INPUT');
    await userEvent.keyboard('alge');
    await expect.poll(texts).toEqual(['Algérie']);
    await userEvent.keyboard('{Enter}');
    expect(host.value()).toBe('dz');
  });

  it('keeps the list open to pick several options', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.multiple.set(true);
    await userEvent.click(find('.trigger'));
    await userEvent.click(byText('[role=option]', 'France'));
    await userEvent.click(byText('[role=option]', 'Tunisie'));
    expect(host.value()).toEqual(['fr', 'tn']);
    expect(isOpen()).toBe(true);
    await userEvent.click(byText('[role=option]', 'France'));
    expect(host.value()).toEqual(['tn']);
  });

  it('is cleared by its button', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.showClear.set(true);
    host.value.set('fr');
    await expect.poll(() => findAll('.clear').length).toBe(1);
    await userEvent.click(find('.clear'));
    expect(host.value()).toBeNull();
  });

  it('does nothing while disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.disabled.set(true);
    await expect.poll(() => find<HTMLButtonElement>('.trigger').disabled).toBe(true);
    find('.chevron').click();
    expect(isOpen()).toBe(false);
  });

  it('is accessible while open', async () => {
    await render(HostComponent);
    await userEvent.click(find('.trigger'));
    await expect.poll(accessibilityProblems).toEqual([]);
  });
});
