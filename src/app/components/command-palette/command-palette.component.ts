import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  output,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { LanguageService } from '../../services/language.service';
import { UiTranslatePipe } from '../../shared/i18n/translate.pipe';
import { searchable } from '../../shared/text/searchable';

export type CommandPaletteItem = {
  // Text or translation key
  label: string;
  // Small text under the label
  description?: string;
  // Title above it, shared with the other commands of the group
  group?: string;
  icon?: string;
  // Other words that find it
  keywords?: string;
  // Only shown, e.g. 'Ctrl+N': listening to it is the app's job
  shortcut?: string;
  disabled?: boolean;
  // What it does. Also given by (run)
  command?: () => void;
};

let nextId = 0;

// "ctrl+k" against the keys pressed. mod is Cmd on a Mac, and Ctrl elsewhere
function isHotkey(event: KeyboardEvent, hotkey: string, isMac: boolean): boolean {
  const keys = hotkey.toLowerCase().split('+').map((key) => key.trim());
  const key = keys.pop();
  const has = (name: string) => keys.includes(name);
  return (
    !!key &&
    event.key?.toLowerCase() === key &&
    event.ctrlKey === (has('ctrl') || (has('mod') && !isMac)) &&
    event.metaKey === (has('meta') || has('cmd') || (has('mod') && isMac)) &&
    event.altKey === has('alt') &&
    event.shiftKey === has('shift')
  );
}

// Search over all the commands of an app, opened with [hotkey] (Ctrl + K, or Cmd + K on a Mac) or
// [(open)]. Put it once in the app root.
// Every word typed must be in the label, the group or the keywords of a command. To search on a server,
// turn [filter] off, listen to (queryChange) and give other [items].
// Keyboard: arrows, Home / End, Enter runs, Escape closes.
// Custom look of a command: <ng-template #item let-item>.
@Component({
  selector: 'm-command-palette',
  imports: [NgTemplateOutlet, UiTranslatePipe],
  templateUrl: './command-palette.component.html',
  styleUrls: ['../../shared/base.scss', './command-palette.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'onHotkey($event)',
  },
})
export class CommandPaletteComponent {
  readonly open = model(false);
  readonly items = input<CommandPaletteItem[]>([]);
  // 'mod+k', 'ctrl+shift+p'... Empty: only [(open)]
  readonly hotkey = input('mod+k');
  readonly placeholder = input('commandPalette.placeholder');
  // What is searched. Emptied when it opens
  readonly query = model('');
  readonly filter = input(true, { transform: booleanAttribute });
  // The app is looking for the commands
  readonly loading = input(false, { transform: booleanAttribute });
  // A command was picked, after its own function
  readonly run = output<CommandPaletteItem>();

  protected readonly itemTpl = contentChild<TemplateRef<{ $implicit: CommandPaletteItem }>>('item');
  private readonly language = inject(LanguageService);
  private readonly document = inject(DOCUMENT);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly id = `m-command-palette-${nextId++}`;

  // By group, in the order of their first command. The best ones first
  protected readonly groups = computed(() => {
    const words = this.filter() ? searchable(this.query()).split(/\s+/).filter(Boolean) : [];
    const t = (key?: string) => (key ? searchable(this.language.t(key)) : '');
    const found = this.items()
      .map((item) => {
        const label = t(item.label);
        const text = [label, t(item.group), t(item.keywords), t(item.description)].join(' ');
        if (!words.every((word) => text.includes(word))) return null;
        const starts = words.filter((word) => label.startsWith(word) || label.includes(` ${word}`));
        return { item, score: starts.length };
      })
      .filter((match) => !!match)
      .sort((a, b) => b.score - a.score);
    const groups = new Map<string, CommandPaletteItem[]>();
    for (const { item } of found) {
      const name = item.group ?? '';
      groups.set(name, [...(groups.get(name) ?? []), item]);
    }
    let index = 0;
    return [...groups].map(([name, items]) => ({
      name,
      items: items.map((item) => ({ item, index: index++ })),
    }));
  });
  protected readonly found = computed(() =>
    this.groups().flatMap(({ items }) => items.map(({ item }) => item)),
  );
  // Goes back to the first one with each search
  protected readonly active = linkedSignal<CommandPaletteItem[], number>({
    source: this.found,
    computation: (items) => Math.max(0, items.findIndex(({ disabled }) => !disabled)),
  });

  constructor() {
    afterRenderEffect((onCleanup) => {
      const dialog = this.dialog().nativeElement;
      if (!this.open()) {
        if (dialog.open) dialog.close();
        return;
      }
      if (!dialog.open) {
        dialog.showModal();
        this.query.set('');
      }
      // The page can't scroll while open
      const { body } = this.document;
      const overflow = body.style.overflow;
      body.style.overflow = 'hidden';
      onCleanup(() => (body.style.overflow = overflow));
    });
    afterRenderEffect(() => {
      if (this.open()) this.field()?.nativeElement.focus();
    });
  }

  protected onHotkey(event: KeyboardEvent) {
    const isMac = /mac|iphone|ipad/i.test(this.document.defaultView?.navigator?.platform ?? '');
    if (!this.hotkey() || !isHotkey(event, this.hotkey(), isMac)) return;
    // The browser has its own one for Ctrl + K
    event.preventDefault();
    if (!event.repeat) this.open.set(!this.open());
  }

  protected keysOf(shortcut: string): string[] {
    return shortcut.split('+').map((key) => key.trim());
  }

  protected onInput(event: Event) {
    this.query.set((event.target as HTMLInputElement).value);
  }

  protected onKeydown(event: KeyboardEvent) {
    const items = this.found();
    const go = (from: number, step: number) => {
      event.preventDefault();
      if (!items.some(({ disabled }) => !disabled)) return;
      let index = (from + items.length) % items.length;
      while (items[index].disabled) index = (index + step + items.length) % items.length;
      this.active.set(index);
      this.field()
        ?.nativeElement.ownerDocument.getElementById(`${this.id}-${index}`)
        ?.scrollIntoView({ block: 'nearest' });
    };
    switch (event.key) {
      case 'ArrowDown':
        return go(this.active() + 1, 1);
      case 'ArrowUp':
        return go(this.active() - 1, -1);
      case 'Home':
        return go(0, 1);
      case 'End':
        return go(items.length - 1, -1);
      case 'Enter': {
        if (event.isComposing) return;
        event.preventDefault();
        const item = items[this.active()];
        if (item) this.pick(item);
      }
    }
  }

  protected pick(item: CommandPaletteItem) {
    if (item.disabled) return;
    // Closed first: the command may open a dialog, or move the focus
    this.open.set(false);
    this.dialog().nativeElement.close();
    item.command?.();
    this.run.emit(item);
  }

  // Escape: the browser would close it on its own, the open state stays in charge
  protected onCancel(event: Event) {
    event.preventDefault();
    this.open.set(false);
  }

  protected onPointerDown(event: PointerEvent) {
    if (event.target === this.dialog().nativeElement) this.open.set(false);
  }
}
