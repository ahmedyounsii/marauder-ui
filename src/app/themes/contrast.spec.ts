import { applyPrimary } from './brand-color';
import { PRIMARY_COLORS, SURFACE_COLORS, ThemePrimary } from './palettes';

// The tokens of colors.scss, as the browser computes them: WCAG AA (4.5:1) with every palette

const root = document.documentElement;
const BRANDS = ['#7c3aed', '#22c55e', '#eab308', '#0b1020', '#fde68a', '#808080', '#ff0000'];
const STATUSES = ['success', 'info', 'warn', 'danger'];
const MODES = ['light', 'dark'];

type Rgb = number[];
let probe: HTMLElement;

// 'rgb(1, 2, 3)', or 'color(srgb 0.1 0.2 0.3)' after a color-mix()
function color(value: string): Rgb {
  probe.style.color = '';
  probe.style.color = value;
  const text = getComputedStyle(probe).color;
  const channels = text.match(/[\d.]+(e-\d+)?/g)!.slice(0, 3).map(Number);
  return text.startsWith('color(') ? channels : channels.map((channel) => channel / 255);
}

const token = (name: string) => color(`var(--m-${name})`);
const tint = (name: string) => color(`color-mix(in srgb, var(--m-${name}) 14%, var(--m-surface-0))`);

function contrast(one: Rgb, other: Rgb) {
  const [light, dark] = [one, other]
    .map((channels) => {
      const [r, g, b] = channels.map((channel) =>
        channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    })
    .sort((a, b) => b - a);
  return light / dark;
}

// Every theme where the two colors are too close
function unreadable(primaries: readonly ThemePrimary[], pairs: () => Record<string, [Rgb, Rgb]>) {
  const found: string[] = [];
  for (const mode of MODES) {
    root.classList.toggle('m-dark', mode === 'dark');
    for (const primary of primaries) {
      applyPrimary(document, primary);
      for (const surface of SURFACE_COLORS) {
        root.setAttribute('data-surface', surface);
        for (const [name, [text, background]] of Object.entries(pairs())) {
          const ratio = contrast(text, background);
          if (ratio < 4.5) found.push(`${mode} ${primary} ${surface}, ${name}: ${ratio.toFixed(2)}`);
        }
      }
    }
  }
  return found;
}

const filled = (name: string): Record<string, [Rgb, Rgb]> => ({
  [`text on ${name}`]: [token(`${name}-contrast-color`), token(`${name}-color`)],
  [`text on ${name}, hover`]: [token(`${name}-contrast-color`), token(`${name}-hover-color`)],
  [`text on ${name}, active`]: [token(`${name}-contrast-color`), token(`${name}-active-color`)],
});

const texts = (name: string, tone: string): Record<string, [Rgb, Rgb]> => ({
  [`${name} text on the page`]: [token(`${name}-text-color`), token('surface-0')],
  [`${name} text on gray`]: [token(`${name}-text-color`), token('surface-100')],
  [`${name} text on a tint`]: [token(`${name}-text-color`), tint(tone)],
});

describe('contrast of the color tokens', () => {
  beforeEach(() => {
    probe = document.body.appendChild(document.createElement('i'));
  });

  afterEach(() => {
    probe.remove();
    root.removeAttribute('data-primary');
    root.removeAttribute('data-surface');
    root.classList.remove('m-dark');
    document.getElementById('m-primary-custom')?.remove();
  });

  it('keeps the primary color at 500, with every palette', () => {
    for (const mode of MODES) {
      root.classList.toggle('m-dark', mode === 'dark');
      for (const primary of [...PRIMARY_COLORS, ...BRANDS]) {
        applyPrimary(document, primary);
        expect(token('primary-color'), `${mode} ${primary}`).toEqual(token('primary-500'));
      }
    }
  });

  it('reads the primary color, with every palette', () => {
    expect(
      unreadable(PRIMARY_COLORS, () => ({
        ...filled('primary'),
        ...texts('primary', 'primary-500'),
      })),
    ).toEqual([]);
  });

  it('reads a brand color', () => {
    expect(
      unreadable(BRANDS, () => ({
        'text on primary': [token('primary-contrast-color'), token('primary-color')],
        'primary text on the page': [token('primary-text-color'), token('surface-0')],
        'primary text on gray': [token('primary-text-color'), token('surface-100')],
      })),
    ).toEqual([]);
  });

  it('reads the statuses', () => {
    const tones = { success: 'green-500', info: 'blue-500', warn: 'orange-500', danger: 'red-500' };
    expect(
      unreadable(['emerald'], () =>
        Object.assign(
          {},
          ...STATUSES.flatMap((name) => [
            filled(name),
            texts(name, tones[name as keyof typeof tones]),
          ]),
        ),
      ),
    ).toEqual([]);
  });

  it('reads the muted texts on the page', () => {
    expect(
      unreadable(['emerald'], () => ({ muted: [token('surface-600'), token('surface-0')] })),
    ).toEqual([]);
  });
});
