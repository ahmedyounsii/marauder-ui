import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { ImageComponent } from './image.component';

const picture = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="${color}"/></svg>`,
  )}`;

@Component({
  imports: [ImageComponent],
  template: `<m-image alt="A wall" width="200px" preview downloadable [src]="src()" />`,
})
class HostComponent {
  readonly src = signal(picture('red'));
}

const look = () => find('.stage img').style.transform;
const open = async () => {
  await userEvent.click(find('.open'));
  await expect.poll(() => findAll('.stage img').length).toBe(1);
};

describe('ImageComponent', () => {
  it('opens on the whole screen, and closes', async () => {
    await render(HostComponent);
    expect(find('.open').getAttribute('aria-label')).toBe('Enlarge the image: A wall');
    await open();
    await expect.poll(accessibilityProblems).toEqual([]);
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => findAll('.stage').length).toBe(0);
    await expect.poll(() => document.activeElement).toBe(find('.open'));
  });

  it('zooms and turns', async () => {
    await render(HostComponent);
    await open();
    await userEvent.click(find('[aria-label="Zoom in"]'));
    await expect.poll(look).toContain('scale(1.25)');
    await userEvent.keyboard('0r');
    await expect.poll(look).toBe('translate(0px, 0px) scale(1) rotate(90deg)');
    for (let i = 0; i < 6; i++) await userEvent.keyboard('-');
    await expect.poll(look).toContain('scale(0.5)');
    expect(find('[aria-label="Zoom out"]').ariaDisabled).toBe('true');
  });

  it('closes with a click around the image', async () => {
    await render(HostComponent);
    await open();
    await userEvent.click(find('.stage'), { position: { x: 20, y: 300 } });
    await expect.poll(() => findAll('.stage').length).toBe(0);
  });

  it('shows an icon for an image that is missing', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.src.set('data:image/png;base64,nope');
    await expect.poll(() => findAll('.missing').length).toBe(1);
    expect(find('.missing').getAttribute('aria-label')).toBe('A wall');
    host.src.set(picture('blue'));
    await expect.poll(() => findAll('.missing').length).toBe(0);
  });
});
