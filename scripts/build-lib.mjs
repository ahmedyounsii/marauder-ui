// Builds the npm package in dist/ui: the list of what it exports (src/public-api.ts), the
// components (ng-packagr), then styles.css with its fonts and the images. Run it with: npm run build:lib
import { execSync } from 'node:child_process';
import { copyFileSync, cpSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { compile } from 'sass';

const DIST = 'dist/ui';
const THEMES = 'src/app/themes';

// Every component, service and helper of these folders, so that a new one is never forgotten
const files = ['components', 'services', 'shared']
  .flatMap((folder) =>
    readdirSync(`src/app/${folder}`, { recursive: true }).map((file) => `${folder}/${file}`),
  )
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => file.endsWith('.ts') && !/\.(stories|spec|d)\.ts$/.test(file))
  .sort();
writeFileSync(
  'src/public-api.ts',
  [
    '// Written by scripts/build-lib.mjs (npm run build:lib): do not edit',
    ...[...files, 'themes/palettes.ts'].map(
      (file) => `export * from './app/${file.slice(0, -3)}';`,
    ),
    '',
  ].join('\n'),
);

execSync('npx ng-packagr -p lib/ng-package.json -c lib/tsconfig.json', { stdio: 'inherit' });

// One file: the icon font, Montserrat and the global styles
const fonts = ['marauder-icons', 'montserrat'].map((name) => {
  cpSync(`${THEMES}/${name}/files`, `${DIST}/fonts`, { recursive: true });
  return readFileSync(`${THEMES}/${name}/${name}.css`, 'utf8').replaceAll('./files/', './fonts/');
});
const styles = compile('src/styles.scss').css.replace('@charset "UTF-8";', '');
writeFileSync(`${DIST}/styles.css`, ['@charset "UTF-8";', ...fonts, styles].join('\n'));

// Images of m-country and m-currency
for (const name of ['flags', 'currencies']) {
  cpSync(`public/${name}`, `${DIST}/assets/${name}`, { recursive: true });
}
copyFileSync('lib/README.md', `${DIST}/README.md`);
