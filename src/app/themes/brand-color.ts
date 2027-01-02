import {
  DEFAULT_PRIMARY_COLOR,
  PRIMARY_COLORS,
  PRIMARY_SHADES,
  PrimaryColor,
  PrimaryShades,
  ThemePrimary,
} from './palettes';

// Primary color of the app's own: its shades, and the style that gives them to the tokens of
// themes/colors.scss. No access to the window here: it also runs on the server

// Average of the built-in palettes, from 50 to 950. Lightness: how far the shade is from 500, to
// 50 on one side and to 950 on the other. Chroma: compared with the one of 500
const LIGHTNESS = [1, 0.91, 0.76, 0.53, 0.26, 0, 0.2, 0.39, 0.57, 0.7, 1];
const CHROMA = [0.1, 0.23, 0.43, 0.66, 0.87, 1, 1.01, 0.93, 0.78, 0.65, 0.45];
const LIGHTEST = 0.976;
const DARKEST = 0.275;

const STYLE_ID = 'm-primary-custom';
const ATTRIBUTE = 'data-primary';

type Rgb = [number, number, number];

// '#7C3AED', '#73e' or '#7c3aedff' to '#7c3aed', without the opacity. Anything else gives null,
// so that nothing but a color can get in the style
export function normalizeHex(color: unknown): string | null {
  if (typeof color !== 'string') return null;
  const hex = color.trim().toLowerCase();
  if (!/^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.test(hex)) return null;
  return hex.length < 6
    ? `#${[...hex.slice(1, 4)].map((digit) => digit + digit).join('')}`
    : hex.slice(0, 7);
}

const toLinear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const fromLinear = (value: number) =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

const linearRgb = (hex: string) =>
  [1, 3, 5].map((start) => toLinear(parseInt(hex.slice(start, start + 2), 16) / 255)) as Rgb;

// OKLab, with the hue as a direction (a and b for a chroma of 1): no angle to convert
function toOklch(hex: string) {
  const [r, g, b] = linearRgb(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const chroma = Math.hypot(x, y);
  return {
    lightness: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    chroma,
    hue: chroma ? [x / chroma, y / chroma] : [0, 0],
  };
}

function toRgb(lightness: number, chroma: number, [x, y]: number[]): Rgb {
  const a = chroma * x;
  const b = chroma * y;
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

// A screen can't show every color: less chroma until it can, with the same lightness and hue
function toHex(lightness: number, chroma: number, hue: number[]): string {
  const visible = (value: number) =>
    toRgb(lightness, value, hue).every((channel) => channel >= -0.0001 && channel <= 1.0001);
  let low = 0;
  let high = chroma;
  if (visible(chroma)) low = chroma;
  else {
    for (let step = 0; step < 16; step++) {
      const middle = (low + high) / 2;
      if (visible(middle)) low = middle;
      else high = middle;
    }
  }
  const channels = toRgb(lightness, low, hue).map((channel) =>
    Math.round(fromLinear(Math.min(1, Math.max(0, channel))) * 255)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${channels.join('')}`;
}

// Every shade of a color, the color itself being 500. A very light or very dark color gets closer
// shades on this side, still in order
export function createShades(hex: string): PrimaryShades {
  const { lightness, chroma, hue } = toOklch(hex);
  const top = Math.max(LIGHTEST, lightness + (1 - lightness) * 0.7);
  const bottom = Math.min(DARKEST, lightness * 0.55);
  return Object.fromEntries(
    PRIMARY_SHADES.map((shade, index) => {
      const end = shade < 500 ? top : bottom;
      const value = lightness + (end - lightness) * LIGHTNESS[index];
      return [shade, shade === 500 ? hex : toHex(value, chroma * CHROMA[index], hue)];
    }),
  ) as PrimaryShades;
}

// WCAG contrast of two colors, from 1 to 21
export function contrast(one: string, other: string): number {
  const [light, dark] = [one, other]
    .map((hex) => {
      const [r, g, b] = linearRgb(hex);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    })
    .sort((a, b) => b - a);
  return light / dark;
}

// Text on the color: white when it can be read (4.5:1), or else black, which then always can
export const contrastColor = (hex: string) =>
  contrast('#ffffff', hex) >= 4.5 ? '#ffffff' : '#000000';

// The primary color as ThemeService keeps it: the name of a palette, '#rrggbb', or every shade.
// null when it is none of them
export function parsePrimary(value: unknown): ThemePrimary | null {
  if (PRIMARY_COLORS.includes(value as PrimaryColor)) return value as PrimaryColor;
  if (!value || typeof value !== 'object') return normalizeHex(value);
  const shades = PRIMARY_SHADES.map((shade) => [
    shade,
    normalizeHex((value as Record<number, unknown>)[shade]),
  ]);
  return shades.every(([, hex]) => hex) ? (Object.fromEntries(shades) as PrimaryShades) : null;
}

// As a text: to compare two colors, and to store one. parsePrimary reads it back after readPrimary
export const primaryKey = (primary: ThemePrimary) =>
  typeof primary === 'string' ? primary : JSON.stringify(primary);

export function readPrimary(text: string | null): ThemePrimary | null {
  if (!text?.startsWith('{')) return parsePrimary(text);
  try {
    return parsePrimary(JSON.parse(text));
  } catch {
    return null;
  }
}

// The color of 500, or null for a built-in palette
export function customColor(primary: ThemePrimary): string | null {
  if (typeof primary !== 'string') return primary[500];
  return PRIMARY_COLORS.includes(primary as PrimaryColor) ? null : primary;
}

// The darkest gray background of a light page, and the lightest one of a dark page (surface-100)
const LIGHT_BACKGROUND = '#dedfdf';
const DARK_BACKGROUND = '#183240';

// The first shade from 500 that can be read as a text on these backgrounds
function textShade(shades: PrimaryShades, dark: boolean) {
  const readable = PRIMARY_SHADES.filter((shade) => shade >= 500).find(
    (shade) =>
      contrast(
        shades[dark ? reversed(shade) : shade],
        dark ? DARK_BACKGROUND : LIGHT_BACKGROUND,
      ) >= 4.5,
  );
  return readable ?? 950;
}

// Same as a palette of colors.scss: reversed in dark mode, 500 stays.
// Filled elements get darker on hover under a white text and lighter under a black one, so that it
// stays readable. 600 and 700 do it in one of the modes, 400 and 300 in the other
export function primaryCss(shades: PrimaryShades): string {
  const text = contrastColor(shades[500]);
  const block = (dark: boolean) => {
    const values: string[] = PRIMARY_SHADES.map(
      (shade) => `--m-primary-palette-${shade}:${shades[dark ? reversed(shade) : shade]}`,
    );
    const reverse = dark === (text === '#ffffff');
    values.push(
      '--m-primary-color:var(--m-primary-500)',
      `--m-primary-text-color:var(--m-primary-${textShade(shades, dark)})`,
      `--m-primary-hover-color:var(--m-primary-${reverse ? 400 : 600})`,
      `--m-primary-active-color:var(--m-primary-${reverse ? 300 : 700})`,
      `--m-primary-contrast-color:${text}`,
    );
    return `{${values.join(';')}}`;
  };
  const selector = `:root[${ATTRIBUTE}='custom']`;
  return `${selector}${block(false)}${selector}.m-dark${block(true)}`;
}

const reversed = (shade: number) =>
  PRIMARY_SHADES[PRIMARY_SHADES.length - 1 - PRIMARY_SHADES.indexOf(shade as 500)];

// Puts the color on <html>: the name of the palette, or 'custom' and a style with the shades. The
// page of the server already has this style: it is used again
export function applyPrimary(document: Document, primary: ThemePrimary, nonce?: string | null) {
  const root = document.documentElement;
  const color = customColor(primary);
  if (!color) {
    if (primary === DEFAULT_PRIMARY_COLOR) root.removeAttribute(ATTRIBUTE);
    else root.setAttribute(ATTRIBUTE, primary as PrimaryColor);
    return;
  }
  const css = primaryCss(typeof primary === 'string' ? createShades(color) : primary);
  let style = document.getElementById(STYLE_ID);
  if (!style) {
    style = document.createElement('style');
    style.id = STYLE_ID;
    if (nonce) style.setAttribute('nonce', nonce);
    // Before the other styles, so that the app can still change a token
    const first = document.head.querySelector('style, link[rel="stylesheet"]');
    document.head.insertBefore(style, first);
  }
  if (style.textContent !== css) style.textContent = css;
  root.setAttribute(ATTRIBUTE, 'custom');
}
