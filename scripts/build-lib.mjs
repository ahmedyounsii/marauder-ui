// Builds the npm package in dist/ui: the list of what it exports (src/public-api.ts), the
// components (ng-packagr), then the styles, the fonts, the images and ng add. Run it with: npm run build:lib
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

// styles.css is what the components need, with the icon font. The others are optional
const font = (name) => {
  cpSync(`${THEMES}/${name}/files`, `${DIST}/fonts`, { recursive: true });
  return readFileSync(`${THEMES}/${name}/${name}.css`, 'utf8').replaceAll('./files/', './fonts/');
};
const sass = (name) => compile(`src/styles/${name}.scss`).css.replace('@charset "UTF-8";', '');
const write = (name, ...parts) =>
  writeFileSync(`${DIST}/${name}.css`, ['@charset "UTF-8";', ...parts].join('\n'));
write('styles', font('marauder-icons'), sass('core'));
write('reset', sass('reset'));
write('utilities', sass('utilities'));
write('montserrat', font('montserrat'));

// Images of m-country and m-currency
for (const name of ['flags', 'currencies']) {
  cpSync(`public/${name}`, `${DIST}/assets/${name}`, { recursive: true });
}
// ng add marauder-ui
execSync('npx tsc -p lib/schematics/tsconfig.json', { stdio: 'inherit' });
for (const file of ['package.json', 'collection.json', 'ng-add/schema.json']) {
  copyFileSync(`lib/schematics/${file}`, `${DIST}/schematics/${file}`);
}

copyFileSync('lib/README.md', `${DIST}/README.md`);
copyFileSync('CHANGELOG.md', `${DIST}/CHANGELOG.md`);
copyFileSync('LICENSE', `${DIST}/LICENSE`);
