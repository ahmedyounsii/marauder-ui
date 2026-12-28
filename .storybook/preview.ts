import { effect, inject, provideEnvironmentInitializer, signal } from '@angular/core';
import { applicationConfig, type Preview } from '@storybook/angular-vite';
import { Language, LanguageService, provideUi } from '../src/app/services/language.service';
import {
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SURFACE_COLOR,
  PRIMARY_COLORS,
  SURFACE_COLORS,
} from '../src/app/themes/palettes';
import '../src/app/themes/marauder-icons/marauder-icons.css';
import '../src/app/themes/montserrat/montserrat.css';
import '../src/styles.scss';

// Language picked in the toolbar, followed by the running stories
const language = signal<Language>('fr');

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
        }),
      ],
    }),
    // Same attributes as ThemeService puts on <html>
    (story, { globals }) => {
      const root = document.documentElement;
      root.classList.toggle('m-dark', globals['mode'] === 'dark');
      root.setAttribute('data-primary', globals['primary']);
      root.setAttribute('data-surface', globals['surface']);
      language.set(globals['language']);
      return story();
    },
  ],
};

export default preview;
