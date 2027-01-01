import { isPlatformBrowser } from '@angular/common';
import {
  computed,
  CSP_NONCE,
  DOCUMENT,
  effect,
  inject,
  Injectable,
  isDevMode,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { applyPrimary, parsePrimary, primaryKey, readPrimary } from '../themes/brand-color';
import {
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SURFACE_COLOR,
  SURFACE_COLORS,
  SurfaceColor,
  ThemePrimary,
} from '../themes/palettes';
import { UI_CONFIG } from './ui-config';

export type ThemeMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'dark-mode';
const DARK_CLASS = 'm-dark';
const PRIMARY_STORAGE_KEY = 'primary-color';
const SURFACE_STORAGE_KEY = 'surface-color';

// Light / dark mode (the m-dark class on <html>) and the primary / surface colors
// (data-primary / data-surface on <html>, read by themes/colors.scss).
// What the user picked comes first, then provideUi({ theme }), then emerald, zinc and the mode of the
// system. Only a choice that is not the default is stored, so that the others follow a new default
@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private document = inject(DOCUMENT);
  private nonce = inject(CSP_NONCE, { optional: true });
  private config = inject(UI_CONFIG).theme ?? {};
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private systemDark = signal(false);

  // The theme of provideUi(), or the one of the package. setPrimary(defaultPrimary) goes back to it
  readonly defaultPrimary = this.checked(this.config.primary, parsePrimary, DEFAULT_PRIMARY_COLOR);
  readonly defaultSurface = this.checked(this.config.surface, parseSurface, DEFAULT_SURFACE_COLOR);
  readonly defaultMode = this.config.mode ?? 'system';

  mode = signal<ThemeMode>(this.initialMode());
  primary = signal<ThemePrimary>(
    readPrimary(this.stored(PRIMARY_STORAGE_KEY)) ?? this.defaultPrimary,
    { equal: (a, b) => primaryKey(a) === primaryKey(b) },
  );
  surface = signal<SurfaceColor>(
    parseSurface(this.stored(SURFACE_STORAGE_KEY)) ?? this.defaultSurface,
  );
  isDark = computed(() =>
    this.mode() === 'system' ? this.systemDark() : this.mode() === 'dark',
  );

  constructor() {
    if (this.isBrowser) {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      this.systemDark.set(media.matches);
      media.addEventListener('change', (event) =>
        this.systemDark.set(event.matches),
      );
    }

    effect(() => {
      this.document.documentElement.classList.toggle(DARK_CLASS, this.isDark());
    });

    effect(() => {
      const mode = this.mode();
      const value = mode === 'system' ? mode : String(mode === 'dark');
      this.store(STORAGE_KEY, mode === this.defaultMode ? null : value);
    });

    effect(() => {
      // Checked again: the signal can be set without setPrimary
      const primary = parsePrimary(this.primary()) ?? this.defaultPrimary;
      const key = primaryKey(primary);
      applyPrimary(this.document, primary, this.nonce);
      this.store(PRIMARY_STORAGE_KEY, key === primaryKey(this.defaultPrimary) ? null : key);
    });

    effect(() => {
      const surface = this.surface();
      const root = this.document.documentElement;
      // The attribute is not needed for the palette of colors.scss
      if (surface === DEFAULT_SURFACE_COLOR) root.removeAttribute('data-surface');
      else root.setAttribute('data-surface', surface);
      this.store(SURFACE_STORAGE_KEY, surface === this.defaultSurface ? null : surface);
    });
  }

  // A palette ('blue'), any CSS hex color ('#7c3aed') or your own shades. Another value gives the
  // default color
  setPrimary(color: ThemePrimary) {
    this.primary.set(this.checked(color, parsePrimary, this.defaultPrimary));
  }

  setSurface(color: SurfaceColor) {
    this.surface.set(color);
  }

  setMode(mode: ThemeMode) {
    this.mode.set(mode);
  }

  toggle() {
    this.mode.set(this.isDark() ? 'light' : 'dark');
  }

  private initialMode(): ThemeMode {
    const stored = this.stored(STORAGE_KEY);
    if (stored === null) return this.defaultMode;
    if (stored === 'system') return stored;
    return stored === 'true' ? 'dark' : 'light';
  }

  private checked<T>(value: unknown, parse: (value: unknown) => T | null, fallback: T): T {
    const parsed = value == null ? fallback : parse(value);
    if (parsed === null && isDevMode()) {
      console.warn(
        `marauder-ui: ${JSON.stringify(value)} is not a theme color, the default one is used. Give a palette, a hex color (#7c3aed), or for the primary color every shade from 50 to 950 in hex.`,
      );
    }
    return parsed ?? fallback;
  }

  // The storage can be blocked by the browser
  private stored(key: string): string | null {
    if (!this.isBrowser) return null;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private store(key: string, value: string | null) {
    if (!this.isBrowser) return;
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch {}
  }
}

const parseSurface = (value: unknown) =>
  SURFACE_COLORS.includes(value as SurfaceColor) ? (value as SurfaceColor) : null;
