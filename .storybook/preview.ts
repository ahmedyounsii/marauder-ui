import { effect, inject, provideEnvironmentInitializer, signal, untracked } from '@angular/core';
import { DocsContainer } from '@storybook/addon-docs/blocks';
import { applicationConfig, type Preview } from '@storybook/angular-vite';
import { GLOBALS_UPDATED, SET_GLOBALS, UPDATE_GLOBALS } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';
import { Language, LanguageService, provideUi } from '../src/app/services/language.service';
import { ThemeMode, ThemeService } from '../src/app/services/theme.service';
import { applyPrimary, parsePrimary } from '../src/app/themes/brand-color';
import {
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SURFACE_COLOR,
  PRIMARY_COLORS,
  SURFACE_COLORS,
  type SurfaceColor,
  type ThemePrimary,
} from '../src/app/themes/palettes';
import '../src/app/themes/marauder-icons/marauder-icons.css';
import '../src/app/themes/montserrat/montserrat.css';
import '../src/styles.scss';
import { createTheme, type Globals, systemDark } from './theme';

// Language picked in the toolbar, followed by the running stories
const language = signal<Language>('en');

// Theme picked in the toolbar
type Theme = { mode: ThemeMode; primary: ThemePrimary; surface: SurfaceColor };
const theme = signal<Theme>(
  { mode: 'light', primary: DEFAULT_PRIMARY_COLOR, surface: DEFAULT_SURFACE_COLOR },
  {
    equal: (a, b) => a.mode === b.mode && a.primary === b.primary && a.surface === b.surface,
  },
);

// The toolbar and the ThemeService of the running stories (m-theme-panel) follow each other
function syncTheme() {
  const service = inject(ThemeService);
  effect(() => {
    const { mode, primary, surface } = theme();
    service.setMode(mode);
    service.setPrimary(primary);
    service.setSurface(surface);
  });
  effect(() => {
    const picked = {
      mode: service.mode(),
      primary: service.primary(),
      surface: service.surface(),
    };
    const current = untracked(theme);
    if (
      picked.mode === current.mode &&
      picked.primary === current.primary &&
      picked.surface === current.surface
    )
      return;
    addons.getChannel().emit(UPDATE_GLOBALS, { globals: picked });
  });
}

// Stories that a docs page shows in an iframe (dialogs, drawers...) don't get its globals from
// Storybook: they read them from the page, which leaves them on its window
type DocsWindow = Window & { marauderGlobals?: Globals };

function docsPageGlobals(): Globals {
  try {
    return (window.parent as DocsWindow).marauderGlobals ?? {};
  } catch {
    // Embedded in another site
    return {};
  }
}

const initialGlobals: Globals = {
  mode: 'light',
  primary: DEFAULT_PRIMARY_COLOR,
  surface: DEFAULT_SURFACE_COLOR,
  language: 'en',
  ...docsPageGlobals(),
};

// The docs pages are rendered again after each change of globals, with the theme built from these
let globals = initialGlobals;
const channel = addons.getChannel();
const follow = (event: { globals: Globals }) => {
  globals = event.globals;
  (window as DocsWindow).marauderGlobals = globals;
};
channel.on(SET_GLOBALS, follow);
channel.on(GLOBALS_UPDATED, follow);
systemDark.addEventListener('change', () => {
  if (globals['mode'] === 'system') channel.emit(UPDATE_GLOBALS, { globals: {} });
});

const title = (name: string) => name[0].toUpperCase() + name.slice(1);

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    // The background comes from the surface palette (--m-surface-0)
    backgrounds: { disable: true },
    controls: { matchers: { color: /color$/i } },
    docs: {
      container: (props: Parameters<typeof DocsContainer>[0]) =>
        DocsContainer({ ...props, theme: createTheme(globals) }),
    },
  },
  initialGlobals,
  globalTypes: {
    mode: {
      description: 'Light / dark mode',
      toolbar: {
        icon: 'mirror',
        dynamicTitle: true,
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
          { value: 'system', title: 'System', icon: 'browser' },
        ],
      },
    },
    primary: {
      description: 'Primary color',
      toolbar: {
        icon: 'paintbrush',
        dynamicTitle: true,
        items: PRIMARY_COLORS.map((value) => ({ value, title: title(value) })),
      },
    },
    surface: {
      description: 'Surface color',
      toolbar: {
        icon: 'contrast',
        dynamicTitle: true,
        items: SURFACE_COLORS.map((value) => ({ value, title: title(value) })),
      },
    },
    language: {
      description: 'Language of the built-in texts',
      toolbar: {
        icon: 'globe',
        dynamicTitle: true,
        items: [
          { value: 'en', title: 'English' },
          { value: 'fr', title: 'Français' },
        ],
      },
    },
  },
  decorators: [
    applicationConfig({
      providers: [
        provideUi({ lang: 'en' }),
        provideEnvironmentInitializer(() => {
          const service = inject(LanguageService);
          effect(() => service.use(language()));
          syncTheme();
        }),
      ],
    }),
    // Same attributes as ThemeService puts on <html>
    (story, { globals }) => {
      const root = document.documentElement;
      const dark =
        globals['mode'] === 'system'
          ? matchMedia('(prefers-color-scheme: dark)').matches
          : globals['mode'] === 'dark';
      root.classList.toggle('m-dark', dark);
      applyPrimary(document, parsePrimary(globals['primary']) ?? DEFAULT_PRIMARY_COLOR);
      root.setAttribute('data-surface', globals['surface']);
      language.set(globals['language']);
      theme.set({
        mode: globals['mode'],
        primary: globals['primary'],
        surface: globals['surface'],
      });
      return story();
    },
  ],
};

export default preview;
