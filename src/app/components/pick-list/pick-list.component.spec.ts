import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { accessibilityProblems, byText, find, findAll, render } from '../../../testing/render';
import { PickListComponent, type PickListLayout, type PickListMove } from './pick-list.component';

type Person = { id: number; name: string };
const PEOPLE: Person[] = ['Asiya', 'Elwin', 'Onyama', 'Anna'].map((name, id) => ({ id, name }));

@Component({
  imports: [PickListComponent],
  template: `
    <div style="transform: translate(20px, 10px); width: 500px">
      <m-pick-list
        [(source)]="source"
        [(target)]="target"
        [(selection)]="selection"
        [disabled]="disabled()"
        [layout]="layout()"
        sourceTitle="People"
        targetTitle="Team"
        targetEmpty="Nobody"
        (moved)="moves.push($event)"
      >
        <ng-template #item let-person>
          <span class="name" [style.height.px]="30 + person.id * 10">{{ person.name }}</span>
        </ng-template>
      </m-pick-list>
    </div>
  `,
})
class HostComponent {
  readonly source = signal<readonly Person[]>(PEOPLE);
  readonly target = signal<readonly Person[]>([]);
  readonly selection = signal<readonly unknown[]>([]);
  readonly disabled = signal(false);
  readonly layout = signal<PickListLayout>('vertical');
  readonly moves: PickListMove<Person>[] = [];
}

const item = (name: string) => byText('m-pick-list [role=option]', name);
const names = (side: string) =>
  findAll(`.panel.${side} [role=option]`).map((element) => element.innerText.trim());
const button = (label: string) => find<HTMLButtonElement>(`button[aria-label="${label}"]`);
const middle = (element: HTMLElement) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};
const frames = async () => {
  for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
};

// Events of the page, to look at the lists in the middle of a drag
function press(element: HTMLElement, pointerType = 'mouse') {
  // The pointer is not a real one
  find('m-pick-list').setPointerCapture = () => {};
  const init = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType };
  const send = (type: string, target: EventTarget, { x, y }: { x: number; y: number }) =>
    target.dispatchEvent(new PointerEvent(type, { ...init, clientX: x, clientY: y }));
  send('pointerdown', element, middle(element));
  return {
    moveTo: async (point: { x: number; y: number }) => {
      send('pointermove', document.body, point);
      await frames();
    },
    release: async (point: { x: number; y: number }) => {
      send('pointerup', document.body, point);
      await frames();
    },
  };
}

describe('PickListComponent', () => {
  it('moves the selected items, then all of them, with the buttons', async () => {
    const { componentInstance: host } = await render(HostComponent);
    expect(button('Move the selection to Team').disabled).toBe(true);
    await userEvent.click(item('Elwin'));
    await userEvent.click(item('Anna'), { modifiers: ['Control'] });
    await userEvent.click(button('Move the selection to Team'));
    await expect.poll(() => names('target')).toEqual(['Elwin', 'Anna']);
    expect(names('source')).toEqual(['Asiya', 'Onyama']);
    expect(host.moves).toMatchObject([{ from: 'source', to: 'target', index: 0 }]);
    await expect.poll(() => document.activeElement).toBe(item('Elwin'));
    expect(find('[aria-live]').textContent).toBe('2 items moved to Team');
    // Still selected: they can come back
    await userEvent.click(button('Move the selection to People'));
    await expect.poll(() => names('source')).toEqual(['Asiya', 'Onyama', 'Elwin', 'Anna']);
    await userEvent.click(button('Move everything to Team'));
    await expect.poll(() => names('source')).toEqual([]);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it('selects a range with Shift', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.click(item('Elwin'));
    await userEvent.click(item('Anna'), { modifiers: ['Shift'] });
    expect(host.selection()).toEqual([1, 2, 3]);
    await userEvent.click(item('Asiya'), { modifiers: ['Shift'] });
    expect(host.selection()).toEqual([0, 1]);
  });

  it('drags with a preview and a placeholder of the size of the item', async () => {
    const { componentInstance: host } = await render(HostComponent);
    const source = item('Onyama');
    const { left, top, width, height } = source.getBoundingClientRect();
    const start = middle(source);
    const drag = press(source);
    await drag.moveTo({ x: start.x + 30, y: start.y + 6 });

    const preview = find('.preview').getBoundingClientRect();
    expect([preview.width, preview.height]).toEqual([width, height]);
    // Under the pointer where it was taken, also in a moved container
    expect(preview.left).toBeCloseTo(left + 30, 0);
    expect(preview.top).toBeCloseTo(top + 6, 0);
    expect(find('.preview').innerText).toBe('Onyama');
    expect(source.offsetHeight).toBe(0);
    const placeholder = find('.panel.source .placeholder').getBoundingClientRect();
    expect([placeholder.width, placeholder.height]).toEqual([width, height]);
    expect(placeholder.top).toBeCloseTo(top, 0);
    expect(find('.placeholder').innerText).toBe('Drop here');
    expect(await accessibilityProblems()).toEqual([]);

    const team = middle(find('.panel.target'));
    await drag.moveTo(team);
    expect(findAll('.placeholder')).toHaveLength(1);
    expect(find('.panel.target .placeholder').offsetHeight).toBe(height);
    expect(findAll('.empty')).toHaveLength(0);
    await drag.release(team);
    expect(names('target')).toEqual(['Onyama']);
    expect(names('source')).toEqual(['Asiya', 'Elwin', 'Anna']);
    expect(findAll('.preview, .placeholder')).toHaveLength(0);
    expect(host.moves).toEqual([{ items: [PEOPLE[2]], from: 'source', to: 'target', index: 0 }]);
  });

  it('drags the other selected items too', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.target.set([{ id: 9, name: 'Ivan' }]);
    host.selection.set([0, 2]);
    await frames();
    const drag = press(item('Onyama'));
    await drag.moveTo(middle(item('Ivan')));
    expect(find('.preview .count').textContent).toBe('2');
    const { x, y } = middle(find('.panel.target'));
    await drag.release({ x, y: y + 60 });
    expect(names('target')).toEqual(['Ivan', 'Asiya', 'Onyama']);
  });

  it('changes the order with the real mouse, without selecting', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.dragAndDrop(item('Asiya'), item('Onyama'), { steps: 8 });
    await expect.poll(() => names('source')).not.toEqual(['Asiya', 'Elwin', 'Onyama', 'Anna']);
    expect(names('source').indexOf('Asiya')).toBeGreaterThan(0);
    expect(host.moves[0]).toMatchObject({ from: 'source', to: 'source' });
    expect(host.selection()).toEqual([]);
  });

  it('cancels with Escape', async () => {
    const { componentInstance: host } = await render(HostComponent);
    const drag = press(item('Asiya'));
    const team = middle(find('.panel.target'));
    await drag.moveTo(team);
    await userEvent.keyboard('{Escape}');
    expect(findAll('.preview, .placeholder')).toHaveLength(0);
    await drag.release(team);
    expect(host.moves).toEqual([]);
    expect(names('source')).toHaveLength(4);
  });

  it('scrolls with a finger, and drags after a long press', async () => {
    const { componentInstance: host } = await render(HostComponent);
    const team = middle(find('.panel.target'));
    const scroll = press(item('Asiya'), 'touch');
    await scroll.moveTo(team);
    await scroll.release(team);
    expect(host.moves).toEqual([]);

    const drag = press(item('Asiya'), 'touch');
    await expect.poll(() => findAll('.preview').length).toBe(1);
    await drag.moveTo(team);
    await drag.release(team);
    expect(names('target')).toEqual(['Asiya']);
  });

  it('works with the keyboard', async () => {
    const { componentInstance: host } = await render(HostComponent);
    await userEvent.keyboard('{Tab}{ArrowDown}');
    expect(document.activeElement).toBe(item('Elwin'));
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await expect.poll(() => names('source')).toEqual(['Asiya', 'Onyama', 'Elwin', 'Anna']);
    await expect.poll(() => document.activeElement).toBe(item('Elwin'));
    await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(host.selection()).toEqual([1, 3]);
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => names('target')).toEqual(['Elwin', 'Anna']);
    await expect.poll(() => document.activeElement).toBe(item('Onyama'));
  });

  it('does nothing when disabled', async () => {
    const { componentInstance: host } = await render(HostComponent);
    host.disabled.set(true);
    host.layout.set('horizontal');
    await frames();
    item('Asiya').click();
    const drag = press(item('Asiya'));
    await drag.moveTo(middle(find('.panel.target')));
    expect(findAll('.preview')).toHaveLength(0);
    expect(host.selection()).toEqual([]);
    expect(findAll<HTMLButtonElement>('.controls button').every((b) => b.disabled)).toBe(true);
  });
});
