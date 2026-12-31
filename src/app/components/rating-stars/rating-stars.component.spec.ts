import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { RatingStarsComponent } from './rating-stars.component';

@Component({
  imports: [RatingStarsComponent],
  template: `
    <m-rating-stars id="edit" editable size="lg" [disabled]="disabled()" [(value)]="value" />
    <m-rating-stars id="read" showValue [count]="12" [value]="3.5" />
    <button id="after" style="position: fixed; right: 0; bottom: 0">After</button>
  `,
})
class HostComponent {
  readonly disabled = signal(false);
  readonly value = signal(0);
}

const stars = () => findAll<HTMLButtonElement>('#edit [role=radio]');
const lit = () => findAll('#edit .on').length;

describe('RatingStarsComponent', () => {
  // The mouse stays where it is for the next files, whose components open under it
  afterEach(() => userEvent.hover(find('#after')));

  it('picks a star with the mouse, and shows the one under it', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.hover(stars()[3]);
    await expect.poll(lit).toBe(4);
    expect(host.value()).toBe(0);
    await userEvent.click(stars()[2]);
    expect(host.value()).toBe(3);
    await userEvent.hover(find('#after'));
    await expect.poll(lit).toBe(3);
    expect(stars()[2].getAttribute('aria-checked')).toBe('true');
  });

  it('moves with the arrows, from 1 to 5', async () => {
    const { componentInstance: host } = await render(HostComponent);
    stars()[0].focus();
    await userEvent.keyboard('{ArrowRight}{ArrowUp}');
    expect(host.value()).toBe(2);
    expect(document.activeElement).toBe(stars()[1]);
    await userEvent.keyboard('{ArrowLeft}{ArrowDown}');
    expect(host.value()).toBe(1);
    host.value.set(5);
    await expect.poll(() => stars().map((star) => star.tabIndex)).toEqual([-1, -1, -1, -1, 0]);
    stars()[4].focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(host.value()).toBe(5);
  });

  it('does not change when disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.disabled.set(true);
    await expect.poll(() => stars().every((star) => star.disabled)).toBe(true);
    stars()[3].click();
    expect(host.value()).toBe(0);
  });

  it('shows an average, the last star partly filled', async () => {
    await render(HostComponent);
    expect(findAll('#read button').length).toBe(0);
    expect(find('#read [role=img]').getAttribute('aria-label')).toBe('Rated 3.5 out of 5');
    const widths = findAll('#read .star-clip').map((clip) => clip.style.width);
    expect(widths).toEqual(['100%', '100%', '100%', '50%', '0%']);
    expect(find('#read .stars-value').innerText).toBe('3.5');
    expect(find('#read .stars-count').innerText).toBe('(12)');
  });

  it('has no accessibility problem', async () => {
    await render(HostComponent);
    expect(stars()[1].getAttribute('aria-label')).toBe('2 out of 5');
    expect(await accessibilityProblems()).toEqual([]);
  });
});
