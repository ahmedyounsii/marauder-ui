import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  viewChild,
} from '@angular/core';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { focusByArrow } from '../../shared/a11y/keyboard';

export type SpeedDialItem = {
  // Text or translation key, shown beside the button
  label: string;
  // Icon classes, e.g. 'mi mi-edit-1'
  icon: string;
  command?: () => void;
  disabled?: boolean;
};

export type SpeedDialDirection = 'up' | 'down' | 'left' | 'right';

let nextId = 0;

// Round button that opens a few actions around it, on the side of [direction]. It stays where it is
// put: to float over the page, give it a fixed position, e.g.
// m-speed-dial { position: fixed; right: 24px; bottom: 24px; }
// Keyboard: Enter or Space opens, the arrows and Home / End move, Escape closes.
@Component({
  selector: 'm-speed-dial',
  imports: [UiTranslatePipe],
  templateUrl: './speed-dial.component.html',
  styleUrls: ['../../shared/base.scss', './speed-dial.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'direction()',
    '[class.open]': 'open()',
    '(document:pointerdown)': 'onOutside($event)',
    '(focusout)': 'onFocusOut($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class SpeedDialComponent {
  readonly items = input<SpeedDialItem[]>([]);
  readonly open = model(false);
  readonly direction = input<SpeedDialDirection>('up');
  // Turns by 45 degrees while open: a plus becomes a cross. Not with [openIcon]
  readonly icon = input('mi mi-add');
  readonly openIcon = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  // false: the labels are only for the screen readers, and the tip of the mouse
  readonly showLabels = input(true, { transform: booleanAttribute });
  // Name of the button, "Actions" by default
  readonly ariaLabel = input('speedDial.label');

  protected readonly menuId = `m-speed-dial-${nextId++}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

  private actions(): HTMLElement[] {
    return [...this.host.nativeElement.querySelectorAll<HTMLElement>('.action:not(:disabled)')];
  }

  protected toggle(event: MouseEvent) {
    const open = !this.open();
    this.open.set(open);
    // With the keyboard (no click count), the focus goes to the first action
    if (open && !event.detail) this.focusFirst();
  }

  private focusFirst() {
    afterNextRender(() => this.actions()[0]?.focus(), { injector: this.injector });
  }

  protected run(item: SpeedDialItem) {
    this.close();
    item.command?.();
  }

  private close() {
    this.open.set(false);
    this.trigger().nativeElement.focus();
  }

  protected onKeydown(event: KeyboardEvent) {
    const onTrigger = event.target === this.trigger().nativeElement;
    if (event.key === 'Escape' && this.open()) {
      // Only the actions, not a dialog around them
      event.preventDefault();
      event.stopPropagation();
      this.close();
    } else if (onTrigger && /^Arrow(Up|Down|Left|Right)$/.test(event.key)) {
      event.preventDefault();
      this.open.set(true);
      this.focusFirst();
    } else if (!onTrigger) {
      // The first action is the nearest to the button: going up is going to the next one
      const actions = this.actions();
      const reversed = this.direction() === 'up' || this.direction() === 'left';
      const isArrow = event.key.startsWith('Arrow');
      focusByArrow(event, reversed && isArrow ? actions.reverse() : actions);
    }
  }

  protected onOutside(event: Event) {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  protected onFocusOut({ relatedTarget }: FocusEvent) {
    // Null: the window lost the focus, or the press was on nothing (see onOutside)
    if (relatedTarget && !this.host.nativeElement.contains(relatedTarget as Node)) {
      this.open.set(false);
    }
  }
}
