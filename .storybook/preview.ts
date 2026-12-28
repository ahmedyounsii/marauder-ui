import { effect, inject, provideEnvironmentInitializer, signal, untracked } from '@angular/core';
import { applicationConfig, type Preview } from '@storybook/angular-vite';
import { UPDATE_GLOBALS } from 'storybook/internal/core-events';
import { addons } from 'storybook/preview-api';
import { Language, LanguageService, provideUi } from '../src/app/services/language.service';
import { ThemeMode, ThemeService } from '../src/app/services/theme.service';
import {
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SURFACE_COLOR,
  PRIMARY_COLORS,
  type PrimaryColor,
  SURFACE_COLORS,
  type SurfaceColor,
} from '../src/app/themes/palettes';
import '../src/app/themes/marauder-icons/marauder-icons.css';
import '../src/app/themes/montserrat/montserrat.css';
import '../src/styles.scss';

// Language picked in the toolbar, followed by the running stories
const language = signal<Language>('fr');

// Theme picked in the toolbar
type Theme = { mode: ThemeMode; primary: PrimaryColor; surface: SurfaceColor };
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

const title = (name: string) => name[0].toUpperCase() + name.slice(1);

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    // The background comes from the surface palette (--m-surface-0)
    backgrounds: { disable: true },
    controls: { matchers: { color: /color$/i } },
  },
  initialGlobals: {
    mode: 'light',
    primary: DEFAULT_PRIMARY_COLOR,
    surface: DEFAULT_SURFACE_COLOR,
    language: 'fr',
  },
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
          { value: 'fr', title: 'Français' },
          { value: 'en', title: 'English' },
        ],
      },
    },
  },
  decorators: [
    applicationConfig({
      providers: [
        provideUi(),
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
      root.setAttribute('data-primary', globals['primary']);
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
