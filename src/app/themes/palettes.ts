// Primary and surface palettes the user can pick from the header appearance menu.
// Their colors are the --m-<color>-* tokens of themes/colors.scss; the choice is applied as
// data-primary / data-surface on <html> (see ThemeService).
export const PRIMARY_COLORS = [
  'emerald',
  'blue',
  'violet',
  'orange',
  'yellow',
  'rose',
] as const;
export type PrimaryColor = (typeof PRIMARY_COLORS)[number];
export const DEFAULT_PRIMARY_COLOR: PrimaryColor = 'emerald';

// Shades of every palette. The surface ones also have a 0
export const PRIMARY_SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
// Your own shades, in hex, for the light mode. They are reversed in dark mode
export type PrimaryShades = Record<(typeof PRIMARY_SHADES)[number], string>;
// A palette, any CSS hex color ('#7c3aed', themes/brand-color.ts makes its shades), or every shade
export type ThemePrimary = PrimaryColor | (string & {}) | PrimaryShades;

export const SURFACE_COLORS = [
  'slate',
  'gray',
  'zinc',
  'neutral',
  'stone',
  'soho',
  'viva',
  'ocean',
  'sand',
  'navy',
  'forest',
  'plum',
  'blush',
] as const;
export type SurfaceColor = (typeof SURFACE_COLORS)[number];
export const DEFAULT_SURFACE_COLOR: SurfaceColor = 'zinc';
