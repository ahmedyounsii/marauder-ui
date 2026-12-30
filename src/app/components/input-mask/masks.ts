// Rules of m-input-mask, without the DOM.
// In a mask: 9 a digit, a a letter, A a letter put in upper case, * a letter or a digit.
// What follows a ? is optional. \ keeps the next character as it is (\a writes an "a").
type MaskSlot = '9' | 'a' | 'A' | '*';
// A character written by the mask, or a slot to fill
export type MaskPart = { literal: string } | { slot: MaskSlot; optional: boolean };
// One item per part: the character typed, '' for an empty slot and for the literals
export type MaskChars = readonly string[];

const ACCEPTS: Record<MaskSlot, RegExp> = {
  '9': /\d/,
  a: /\p{L}/u,
  A: /\p{L}/u,
  '*': /[\p{L}\d]/u,
};

export function parseMask(mask: string): MaskPart[] {
  const parts: MaskPart[] = [];
  let optional = false;
  for (let i = 0; i < mask.length; i++) {
    const char = mask[i];
    if (char === '\\' && i + 1 < mask.length) parts.push({ literal: mask[++i] });
    else if (char === '?') optional = true;
    else if (char in ACCEPTS) parts.push({ slot: char as MaskSlot, optional });
    else parts.push({ literal: char });
  }
  return parts;
}

const isSlot = (part: MaskPart | undefined) => !!part && 'slot' in part;

// First slot from this position, or the end of the mask
function nextSlot(parts: MaskPart[], from: number): number {
  let index = from;
  while (index < parts.length && !isSlot(parts[index])) index++;
  return index;
}

// Position of the last character, -1 when there is none
const lastFilled = (chars: MaskChars) =>
  chars.reduce((last, char, i) => (char ? i : last), -1);

// Where the typing goes on: the slot after the last character
export function maskEntry(parts: MaskPart[], chars: MaskChars): number {
  return nextSlot(parts, lastFilled(chars) + 1);
}

// The whole mask, with slotChar in the empty slots: "12/__/____"
export function maskGuide(parts: MaskPart[], chars: MaskChars, slotChar: string): string {
  return parts
    .map((part, i) => ('literal' in part ? part.literal : chars[i] || slotChar))
    .join('');
}

// Every slot is filled, without a hole. The optional ones can be left empty
export function isMaskComplete(parts: MaskPart[], chars: MaskChars): boolean {
  const last = lastFilled(chars);
  return (
    last >= 0 &&
    parts.every((part, i) => 'literal' in part || !!chars[i] || (part.optional && i > last))
  );
}

// Text of a complete mask, cut after the last character when optional slots are empty
export function maskText(parts: MaskPart[], chars: MaskChars): string {
  const full = parts.every((part, i) => 'literal' in part || !!chars[i]);
  const end = full ? parts.length : lastFilled(chars) + 1;
  return maskGuide(parts, chars, '').slice(0, end);
}

// Writes a text from a position: the characters that fit no slot are skipped
function insert(parts: MaskPart[], chars: string[], text: string, from: number): number {
  const first = nextSlot(parts, 0);
  let index = from;
  if (index <= first) {
    index = first;
    // Pasted with the start of the mask, e.g. "+216 20 123 456"
    const prefix = maskGuide(parts.slice(0, first), [], '').trim();
    const trimmed = text.trimStart();
    if (prefix && trimmed.startsWith(prefix)) text = trimmed.slice(prefix.length);
  }
  for (const char of text) {
    const part = parts[index];
    if (part && 'literal' in part && part.literal === char) {
      index++;
      continue;
    }
    const slotIndex = nextSlot(parts, index);
    const slot = parts[slotIndex];
    if (!slot || !('slot' in slot)) break;
    if (ACCEPTS[slot.slot].test(char)) {
      chars[slotIndex] = slot.slot === 'A' ? char.toLocaleUpperCase() : char;
      index = slotIndex + 1;
      continue;
    }
    // A separator typed early goes to its place: "1/" leaves the second digit empty
    const next = parts.findIndex((other, i) => i > slotIndex && 'literal' in other);
    const separator = parts[next];
    if (separator && 'literal' in separator && separator.literal === char) index = next + 1;
  }
  return nextSlot(parts, index);
}

export function fillMask(parts: MaskPart[], text: string): string[] {
  const chars = parts.map(() => '');
  insert(parts, chars, text, 0);
  return chars;
}

// What the user did to the field, from its text before and after. Each character keeps its slot:
// typing replaces the next one, deleting leaves a hole, so nothing moves to a slot it does not fit
export function editMask(
  parts: MaskPart[],
  before: { chars: MaskChars; text: string },
  after: { text: string; caret: number },
  forward = false,
): { chars: string[]; caret: number } {
  const kept = after.text.slice(after.caret);
  let start = 0;
  let end = before.text.length;
  let added = after.text;
  if (before.text.endsWith(kept)) {
    end -= kept.length;
    added = after.text.slice(0, after.caret);
    while (start < end && start < added.length && before.text[start] === added[start]) start++;
    added = added.slice(start);
  }

  const chars = [...before.chars];
  if (added) {
    chars.fill('', start, end);
    // Typed after the last slot (End key): goes on where the typing stopped
    if (nextSlot(parts, start) === parts.length) start = maskEntry(parts, chars);
    return { chars, caret: insert(parts, chars, added, start) };
  }
  if (end - start !== 1) {
    // A selection, or several characters at once (Ctrl+Backspace)
    chars.fill('', start, end);
    return { chars, caret: Math.max(start, nextSlot(parts, 0)) };
  }
  // One character: the literals are skipped, up to the slot before (Backspace) or after (Delete)
  let slot = start;
  if (forward) slot = nextSlot(parts, start);
  else while (slot >= 0 && !isSlot(parts[slot])) slot--;
  if (slot < 0 || slot >= parts.length) return { chars, caret: forward ? start : nextSlot(parts, 0) };
  chars[slot] = '';
  return { chars, caret: forward ? slot + 1 : slot };
}
