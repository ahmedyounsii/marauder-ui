import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, find, findAll, render } from '../../../testing/render';
import { type ChipRejection, InputChipsComponent } from './input-chips.component';

@Component({
  imports: [FormsModule, InputChipsComponent],
  template: `
    <form (submit)="submitted = submitted + 1">
      <m-input-chips
        ariaLabel="Tags"
        [max]="max()"
        [accept]="accept()"
        [(ngModel)]="value"
        name="tags"
        (rejected)="rejected.push($event)"
      />
    </form>
  `,
})
class HostComponent {
  readonly value = signal<string[]>([]);
  readonly max = signal(0);
  readonly accept = signal<((text: string) => boolean) | null>(null);
  readonly rejected: ChipRejection[] = [];
  submitted = 0;
}

const field = () => find<HTMLInputElement>('m-input-chips input');
const paste = (text: string) => {
  const data = new DataTransfer();
  data.setData('text', text);
  field().dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, cancelable: true }));
};

describe('InputChipsComponent', () => {
  it('adds with Enter, a separator, and when it is left', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.type(field(), 'red{Enter}');
    expect(host.value()).toEqual(['red']);
    expect(host.submitted).toBe(0);
    await userEvent.type(field(), 'green,bl');
    expect(host.value()).toEqual(['red', 'green']);
    expect(field().value).toBe('bl');
    await userEvent.type(field(), 'ue');
    await userEvent.tab();
    await expect.poll(() => host.value()).toEqual(['red', 'green', 'blue']);
    await expect.poll(accessibilityProblems).toEqual([]);
  });

  it('splits a pasted list', async () => {
    const { componentInstance: host } = await render(HostComponent);
    paste('a@b.c; d@e.f\r\ng@h.i');
    expect(host.value()).toEqual(['a@b.c', 'd@e.f', 'g@h.i']);
  });

  it('removes with the keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.value.set(['a', 'b', 'c']);
    await expect.poll(() => findAll('.chip').length).toBe(3);
    await userEvent.click(field());
    await userEvent.keyboard('{Backspace}');
    await expect.poll(() => host.value()).toEqual(['a', 'b']);
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Remove a');
    await userEvent.keyboard('{Delete}');
    await expect.poll(() => host.value()).toEqual(['b']);
    expect(document.activeElement).toBe(field());
  });

  it('turns away the same text, too many, and what the app refuses', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.max.set(2);
    host.accept.set((text) => text !== 'bad');
    await userEvent.type(field(), 'Été{Enter}ete{Enter}');
    expect(field().value).toBe('ete');
    await expect.poll(() => field().getAttribute('aria-invalid')).toBe('true');
    await userEvent.clear(field());
    await userEvent.type(field(), 'bad{Enter}');
    await userEvent.clear(field());
    await userEvent.type(field(), 'ok{Enter}more{Enter}');
    expect(host.value()).toEqual(['Été', 'ok']);
    expect(host.rejected.map(({ reason }) => reason)).toEqual(['duplicate', 'invalid', 'max']);
  });
});
