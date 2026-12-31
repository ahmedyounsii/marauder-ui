import { Component, signal } from '@angular/core';
import { page, userEvent } from 'vitest/browser';
import { find, render } from '../../../testing/render';
import {
  CarouselComponent,
  CarouselItemComponent,
  type CarouselNavPos,
  type CarouselResponsive,
} from './carousel.component';

@Component({
  imports: [CarouselComponent, CarouselItemComponent],
  template: `
    <m-carousel
      [(value)]="value"
      [numVisible]="4"
      [numScroll]="4"
      [responsiveConfig]="config()"
      [loop]="loop()"
      [navPos]="navPos()"
      [autoplay]="autoplay()"
    >
      @for (item of items; track item) {
        <m-carousel-item
          ><div style="height:50px">{{ item }}</div></m-carousel-item
        >
      }
    </m-carousel>
  `,
})
class HostComponent {
  readonly items = [1, 2, 3, 4, 5, 6, 7];
  readonly value = signal(0);
  readonly loop = signal(false);
  readonly navPos = signal<CarouselNavPos>('sides');
  readonly autoplay = signal(0);
  // Not sorted: the order doesn't matter
  readonly config = signal<CarouselResponsive[]>([
    { width: 600, numVisible: 2, numScroll: 1 },
    { width: 900, numVisible: 3, numScroll: 2 },
  ]);
}

describe('CarouselComponent', () => {
  const shown = () =>
    [...document.querySelectorAll('m-carousel-item:not([inert])')].map((item) =>
      item.textContent?.trim(),
    );
  const dots = () => document.querySelectorAll('.dot').length;
  // Distance between the first slide shown and the start of the track
  const offset = () =>
    find('m-carousel-item:not([inert])').getBoundingClientRect().left -
    find('.track').getBoundingClientRect().left;

  it('shows and passes the slides set for the width of the screen', async () => {
    await page.viewport(800, 600);
    await render(HostComponent);
    await expect.poll(shown).toEqual(['1', '2', '3']);
    expect(dots()).toBe(3);
    await userEvent.click(find('.next'));
    await expect.poll(shown).toEqual(['3', '4', '5']);
    await userEvent.click(find('.next'));
    await expect.poll(shown).toEqual(['5', '6', '7']);
    await expect.poll(offset).toBeCloseTo(0, 0);
    expect(find<HTMLButtonElement>('.next').disabled).toBe(true);
  });

  it('uses its own inputs on wider screens, and stops on the last slides', async () => {
    await page.viewport(1200, 600);
    await render(HostComponent);
    await expect.poll(shown).toEqual(['1', '2', '3', '4']);
    expect(dots()).toBe(2);
    await userEvent.click(find('.next'));
    await expect.poll(shown).toEqual(['4', '5', '6', '7']);
    await userEvent.click(find('.previous'));
    await expect.poll(shown).toEqual(['1', '2', '3', '4']);
  });

  it('keeps the current slide on screen when the width changes', async () => {
    await page.viewport(500, 600);
    const { componentInstance: host } = await render(HostComponent);
    await expect.poll(shown).toEqual(['1', '2']);
    for (let i = 0; i < 3; i++) await userEvent.click(find('.next'));
    await expect.poll(shown).toEqual(['4', '5']);
    await page.viewport(800, 600);
    await expect.poll(shown).toEqual(['3', '4', '5']);
    await expect.poll(offset).toBeCloseTo(0, 0);
    expect(host.value()).toBe(2);
  });

  it('jumps over several stops with the dots', async () => {
    await page.viewport(500, 600);
    await render(HostComponent);
    await expect.poll(shown).toEqual(['1', '2']);
    await userEvent.click(find('.dot:last-child'));
    await expect.poll(shown).toEqual(['6', '7']);
    await expect.poll(offset).toBeCloseTo(0, 0);
    await userEvent.click(find('.dot:first-child'));
    await expect.poll(offset).toBeCloseTo(0, 0);
    expect(shown()).toEqual(['1', '2']);
  });

  it('puts the arrows in place of the dots with bottom-center, and keeps the pause button', async () => {
    await page.viewport(800, 600);
    const { componentInstance: host } = await render(HostComponent);
    host.navPos.set('bottom-left');
    await expect.poll(() => !!document.querySelector('.controls .bottom-left')).toBe(true);
    expect(dots()).toBe(3);
    host.navPos.set('bottom-center');
    await expect.poll(dots).toBe(0);
    await userEvent.click(find('.controls .next'));
    await expect.poll(shown).toEqual(['3', '4', '5']);
    host.autoplay.set(60000);
    await expect.poll(() => !!document.querySelector('.play')).toBe(true);
  });

  it('goes back to the first slides after the last ones with loop', async () => {
    await page.viewport(800, 600);
    const { componentInstance: host } = await render(HostComponent);
    host.loop.set(true);
    await expect.poll(() => find<HTMLButtonElement>('.previous').disabled).toBe(false);
    await userEvent.click(find('.previous'));
    await expect.poll(shown).toEqual(['5', '6', '7']);
    await userEvent.click(find('.next'));
    await expect.poll(shown).toEqual(['1', '2', '3']);
  });
});
