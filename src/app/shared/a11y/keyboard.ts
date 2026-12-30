// Keyboard helpers shared by the components: focus kept inside a modal panel, and arrow keys
// moving the focus in a group of buttons (WAI-ARIA Authoring Practices).

const FOCUSABLE = [
  'a[href]',
  'button:not(:disabled)',
  'input:not(:disabled):not([type="hidden"])',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(', ');

// What Tab can reach inside the container, in order: shown, not inert
export function focusableIn(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => !element.closest('[inert]') && element.getClientRects().length > 0,
  );
}

// From a keydown of a modal panel: Tab after the last control goes back to the first one,
// Shift + Tab before the first one goes to the last one, so the focus never leaves the panel
export function trapTab(event: KeyboardEvent, container: HTMLElement) {
  if (event.key !== 'Tab') return;
  const items = focusableIn(container);
  const active = container.ownerDocument.activeElement;
  if (!items.length) {
    event.preventDefault();
    container.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

export type ArrowOrientation = 'horizontal' | 'vertical' | 'both';

// From a keydown in a group: the arrows go to the previous / next item (wrapping around), Home
// to the first, End to the last. Left and right follow the reading direction (right to left in
// Arabic). Returns the focused item, or null when the key is not one of them.
export function focusByArrow(
  event: KeyboardEvent,
  items: HTMLElement[],
  orientation: ArrowOrientation = 'both',
): HTMLElement | null {
  const index = items.indexOf(event.target as HTMLElement);
  if (index === -1) return null;
  const rtl = getComputedStyle(items[index]).direction === 'rtl';
  const horizontal = orientation !== 'vertical';
  const vertical = orientation !== 'horizontal';
  const moves: Record<string, number | undefined> = {
    ArrowRight: horizontal ? (rtl ? index - 1 : index + 1) : undefined,
    ArrowLeft: horizontal ? (rtl ? index + 1 : index - 1) : undefined,
    ArrowDown: vertical ? index + 1 : undefined,
    ArrowUp: vertical ? index - 1 : undefined,
    Home: 0,
    End: items.length - 1,
  };
  const next = moves[event.key];
  if (next === undefined) return null;
  event.preventDefault();
  const item = items[(next + items.length) % items.length];
  item.focus();
  return item;
}
