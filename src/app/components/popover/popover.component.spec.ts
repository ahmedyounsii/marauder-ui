import { Component, signal, viewChild } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { find, focused, render } from '../../../testing/render';
import { PopoverComponent } from './popover.component';

@Component({
  imports: [PopoverComponent],
  template: `
    <button id="trigger" (click)="outer.toggle($event)">Open</button>
    <button id="other">Other</button>
    <m-popover #outer id="outer" [offset]="offset()" [paddingContent]="padding()" [paddingContentX]="paddingX()" (closed)="closed = closed + 1">
      <button id="first" (click)="inner.toggle($event)">First</button>
      <m-popover #inner id="inner"><button id="deep">Deep</button></m-popover>
    </m-popover>
  `,
})
class HostComponent {
  readonly outer = viewChild.required<PopoverComponent>('outer');
  readonly inner = viewChild.required<PopoverComponent>('inner');
  readonly offset = signal(10);
  readonly padding = signal<string | number | null>(null);
  readonly paddingX = signal<string | number | null>(null);
  closed = 0;
}

describe('PopoverComponent', () => {
  async function open() {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(find('#trigger'));
    await expect.poll(focused).toBe('First');
    return host;
  }

  it('opens under its trigger and focuses its first control', async () => {
    const host = await open();
    expect(host.outer().open()).toBe(true);
    const trigger = find('#trigger').getBoundingClientRect();
    // Once its transition is over
    await expect
      .poll(() => find('#outer > .panel').getBoundingClientRect().top)
      .toBeCloseTo(trigger.bottom + 10, 0);
  });

  it('closes with its trigger', async () => {
    const host = await open();
    await userEvent.click(find('#trigger'));
    expect(host.outer().open()).toBe(false);
    expect(host.closed).toBe(1);
  });

  it('closes on Escape and gives the focus back', async () => {
    const host = await open();
    await userEvent.keyboard('{Escape}');
    expect(host.outer().open()).toBe(false);
    expect(focused()).toBe('Open');
  });

  it('closes when the focus or a press goes elsewhere', async () => {
    const host = await open();
    find('#other').focus();
    expect(host.outer().open()).toBe(false);
    await userEvent.click(find('#trigger'));
    await userEvent.click(find('#other'));
    expect(host.outer().open()).toBe(false);
  });

  it('closes one level at a time with Escape', async () => {
    const host = await open();
    await userEvent.click(find('#first'));
    await expect.poll(focused).toBe('Deep');
    await userEvent.keyboard('{Escape}');
    expect(host.inner().open()).toBe(false);
    expect(host.outer().open()).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(host.outer().open()).toBe(false);
  });

  it('replaces its padding', async () => {
    const host = await open();
    const padding = () => getComputedStyle(find('#outer > .panel')).padding;
    expect(padding()).toBe('12px');
    host.paddingX.set(24);
    await expect.poll(padding).toBe('12px 24px');
    host.padding.set('0px');
    await expect.poll(padding).toBe('0px 24px');
    host.paddingX.set(null);
    await expect.poll(padding).toBe('0px');
  });

  it('stays inside the window', async () => {
    const { componentInstance: host } = await render(HostComponent);
    find('#trigger').style.cssText = 'position:fixed;right:0;bottom:0';
    await userEvent.click(find('#trigger'));
    await expect.poll(() => host.outer().positioned()).toBe(true);
    const { right, bottom } = find('#outer > .panel').getBoundingClientRect();
    expect(right).toBeLessThanOrEqual(window.innerWidth);
    expect(bottom).toBeLessThanOrEqual(find('#trigger').getBoundingClientRect().top);
  });
});
