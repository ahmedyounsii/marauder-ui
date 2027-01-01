import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { GalleryComponent, type GalleryImage } from './gallery.component';

const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="${color}"/></svg>`,
  )}`;

@Component({
  imports: [GalleryComponent],
  template: `
    <m-gallery
      style="width: 400px"
      ariaLabel="House"
      [images]="images()"
      [layout]="layout()"
      [(index)]="index"
    />
  `,
})
class HostComponent {
  readonly images = signal<GalleryImage[]>([
    { src: picture('red'), alt: 'Front', caption: 'From the street' },
    { src: picture('green'), alt: 'Garden' },
    { src: picture('blue'), alt: 'Pool' },
  ]);
  readonly layout = signal<'single' | 'grid'>('single');
  readonly index = signal(0);
}

const shown = () => find<HTMLImageElement>('.image').alt;

describe('GalleryComponent', () => {
  it('goes from one image to another', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(shown()).toBe('Front');
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.click(find('.nav.previous'));
    await expect.poll(shown).toBe('Pool');
    await userEvent.click(findAll('.thumb')[1]);
    await expect.poll(shown).toBe('Garden');
    findAll('.thumb')[1].focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(shown).toBe('Pool');
    expect(host.index()).toBe(2);
    expect(document.activeElement).toBe(findAll('.thumb')[2]);
  });

  it('opens the whole screen at the image shown', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(find('.enlarge'));
    await expect.poll(() => find<HTMLImageElement>('.stage img').alt).toBe('Front');
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => find<HTMLImageElement>('.stage img').alt).toBe('Garden');
    expect(host.index()).toBe(1);
    await userEvent.keyboard('{Escape}');
    await expect.poll(shown).toBe('Garden');
  });

  it('shows all the images in a grid', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.layout.set('grid');
    await expect.poll(() => findAll('button.tile').length).toBe(3);
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.click(findAll('.tile')[2]);
    await expect.poll(() => find<HTMLImageElement>('.stage img').alt).toBe('Pool');
  });

  it('keeps showing an image when there are fewer', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.index.set(2);
    await expect.poll(shown).toBe('Pool');
    host.images.update((images) => images.slice(0, 1));
    await expect.poll(shown).toBe('Front');
    expect(findAll('.thumb').length).toBe(0);
  });
});
