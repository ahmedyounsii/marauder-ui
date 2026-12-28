import type { StorybookConfig } from '@storybook/angular-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.ts'],
  storySorts: [
    { order: ['Foundations', 'Actions', 'Forms', 'Overlays', 'Feedback', 'Display'] },
  ],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: {
    name: '@storybook/angular-vite',
    // The components' inline `styles` are written in SCSS
    options: { inlineStylesExtension: 'scss' },
  },
  core: { disableTelemetry: true },
};

export default config;
