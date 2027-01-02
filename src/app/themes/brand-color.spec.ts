import {
  contrast,
  contrastColor,
  createShades,
  normalizeHex,
  parsePrimary,
  primaryCss,
  primaryKey,
  readPrimary,
} from './brand-color';
import { PRIMARY_SHADES } from './palettes';

const COLORS = [
  '#7c3aed',
  '#10b981',
  '#eab308',
  '#ff0000',
  '#1e3a8a',
  '#0b1020',
  '#fde68a',
  '#808080',
];

describe('normalizeHex', () => {
  it('reads every CSS hex color, without its opacity', () => {
    expect(['#7C3AED', ' #7c3aed ', '#73e', '#73ef', '#7c3aed80'].map(normalizeHex)).toEqual([
      '#7c3aed',
      '#7c3aed',
      '#7733ee',
      '#7733ee',
      '#7c3aed',
    ]);
  });

  it('refuses the rest', () => {
    for (const value of ['7c3aed', '#7c3ae', '#ggg', 'red', '', null, 3, '#fff;}</style>'])
      expect(normalizeHex(value)).toBeNull();
  });
});

describe('createShades', () => {
  it('has every shade, with the color itself at 500', () => {
    for (const color of COLORS) {
      const shades = createShades(color);
      expect(Object.keys(shades).map(Number)).toEqual([...PRIMARY_SHADES]);
      expect(Object.values(shades).every((shade) => /^#[\da-f]{6}$/.test(shade))).toBe(true);
      expect(shades[500]).toBe(color);
    }
  });

  it('goes from light to dark', () => {
    for (const color of COLORS) {
      const onWhite = Object.values(createShades(color)).map((shade) => contrast('#ffffff', shade));
      for (let index = 1; index < onWhite.length; index++)
        expect(onWhite[index], `${color}, shade ${index}`).toBeGreaterThan(onWhite[index - 1]);
    }
  });

  it('keeps a gray gray', () => {
    for (const shade of Object.values(createShades('#808080')))
      expect(shade).toMatch(/^#([\da-f]{2})\1\1$/);
  });
});

describe('contrastColor', () => {
  it('measures the contrast of WCAG', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#ffffff', '#767676')).toBeCloseTo(4.54, 2);
  });

  it('can always be read', () => {
    for (let value = 0; value < 256; value++) {
      const gray = `#${value.toString(16).padStart(2, '0').repeat(3)}`;
      expect(contrast(contrastColor(gray), gray)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrastColor('#7c3aed')).toBe('#ffffff');
    expect(contrastColor('#eab308')).toBe('#000000');
  });
});

describe('parsePrimary', () => {
  const shades = createShades('#7c3aed');

  it('takes a palette, a color or every shade', () => {
    expect(parsePrimary('blue')).toBe('blue');
    expect(parsePrimary('#73E')).toBe('#7733ee');
    expect(parsePrimary({ ...shades, 50: '#FFF' })).toEqual({ ...shades, 50: '#ffffff' });
  });

  it('refuses an unknown name and missing or wrong shades', () => {
    expect(parsePrimary('pinkish')).toBeNull();
    expect(parsePrimary({ 500: '#7c3aed' })).toBeNull();
    expect(parsePrimary({ ...shades, 950: 'navy' })).toBeNull();
    expect(parsePrimary(undefined)).toBeNull();
  });

  it('reads back what is stored', () => {
    for (const value of ['rose', '#7c3aed', shades])
      expect(readPrimary(primaryKey(value))).toEqual(value);
    expect(readPrimary('{oops')).toBeNull();
    expect(readPrimary(null)).toBeNull();
  });
});

it('reverses the shades in dark mode, like colors.scss', () => {
  const shades = createShades('#7c3aed');
  const [light, dark] = primaryCss(shades).split('}');
  PRIMARY_SHADES.forEach((shade, index) => {
    const opposite = PRIMARY_SHADES[PRIMARY_SHADES.length - 1 - index];
    expect(light).toContain(`--m-primary-palette-${shade}:${shades[shade]};`);
    expect(dark).toContain(`--m-primary-palette-${shade}:${shades[opposite]};`);
  });
  expect(dark).toContain('.m-dark{');
});
