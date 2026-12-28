import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

// Logo in the sidebar. Setting a theme stops Storybook from following the system's light / dark
// mode by itself, so it is read here
const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;

addons.setConfig({
  theme: create({
    base: dark ? 'dark' : 'light',
    brandTitle: 'marauder ui',
    brandUrl: './',
    brandTarget: '_self',
    brandImage: dark ? './logo/marauder-ui-dark.svg' : './logo/marauder-ui.svg',
  }),
});
