// @ts-ignore: Node built-in, @types/node isn't installed
import { readFileSync } from 'node:fs';
import type { StorybookConfig } from '@storybook/angular-vite';

// The color tokens (plain CSS, despite the extension), for the theme built in theme.ts
const colors = () =>
  readFileSync(new URL('../src/app/themes/colors.scss', import.meta.url), 'utf8');

// Selected story: same colors as a primary button (Storybook always writes it in white,
// which can't be read on yellow)
const selectedStory = `
  .sidebar-container [data-selected='true'],
  .sidebar-container [data-selected='true'] svg {
    color: var(--m-primary-contrast-color) !important;
  }
  .sidebar-container [data-selected='true']::before {
    background: var(--m-primary-color) !important;
  }
`;

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.ts'],
  storySorts: [
    { order: ['Introduction', 'Theme', 'Icons', 'Actions', 'Forms', 'Overlays', 'Feedback', 'Display'] },
  ],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/angular-vite',
    // The components' inline `styles` are written in SCSS
    options: { inlineStylesExtension: 'scss' },
  },
  // Logo and favicon
  staticDirs: ['../public'],
  managerHead: (head = '') => `${head}<style>${colors()}${selectedStory}</style>`,
  core: { disableTelemetry: true },
};

export default config;
