import { GLOBALS_UPDATED, SET_GLOBALS } from 'storybook/internal/core-events';
import { addons } from 'storybook/manager-api';
import { createTheme, type Globals, systemDark } from './theme';

// Storybook's own UI (sidebar, toolbar, panels) follows the theme picked in the toolbar. The color
// tokens are added to this page by main.ts

// Until the preview sends its globals, the ones it will restore from the URL
// (?globals=mode:dark;primary:blue), so that a reload doesn't flash the default theme
let globals: Globals = Object.fromEntries(
  (new URLSearchParams(location.search).get('globals') ?? '')
    .split(';')
    .map((entry) => entry.split(':')),
);

addons.setConfig({ theme: createTheme(globals) });

addons.register('marauder-ui/theme', (api) => {
  // Not addons.setConfig, which would also reset the size of the sidebar and panels
  const update = () => api.setOptions({ theme: createTheme(globals) });
  const follow = (event: { globals: Globals }) => {
    globals = event.globals;
    update();
  };
  api.on(SET_GLOBALS, follow);
  api.on(GLOBALS_UPDATED, follow);
  systemDark.addEventListener('change', update);
});
