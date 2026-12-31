// Measures what the package adds to an app: small apps built for production by Angular, compared
// with an empty one. Run it with: npm run build:lib, then npm run size.
// Fails when one gets more than 5% larger than in size-known.json. -- --update writes the new sizes
import { execFile } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';

const ROOT = 'dist/size';
const KNOWN = 'scripts/size-known.json';
const MARGIN = 1.05;
const update = process.argv.includes('--update');
const run = promisify(execFile);

const EVERYTHING = `import * as ui from 'marauder-ui';
(globalThis as any).ui = ui;`;
const APPS = {
  empty: {},
  button: { classes: ['ButtonComponent'], template: '<m-button>Save</m-button>' },
  select: { classes: ['SelectComponent'], template: '<m-select [options]="[]" />' },
  table: { classes: ['TableComponent'], template: '<m-table [config]="[]" [data]="[]" />' },
  'dynamic-form': {
    classes: ['DynamicFormComponent'],
    template: '<m-dynamic-form [fields]="[]" />',
  },
  everything: { extra: EVERYTHING },
};

const main = ({ classes = [], template = 'Hello', extra = '' }) => `
import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
${classes.length ? `import { ${classes.join(', ')} } from 'marauder-ui';` : ''}
${extra}
@Component({ selector: 'app-root', imports: [${classes.join(', ')}], template: \`${template}\` })
class App {}
bootstrapApplication(App);
`;

// One workspace with an app each. In the project folder, to use its node_modules
rmSync(ROOT, { recursive: true, force: true });
const projects = {};
for (const [name, app] of Object.entries(APPS)) {
  mkdirSync(join(ROOT, name), { recursive: true });
  writeFileSync(join(ROOT, name, 'main.ts'), main(app));
  writeFileSync(join(ROOT, name, 'index.html'), '<!doctype html><app-root></app-root>');
  projects[name] = {
    projectType: 'application',
    root: name,
    architect: {
      build: {
        builder: '@angular/build:application',
        options: {
          browser: `${name}/main.ts`,
          index: `${name}/index.html`,
          tsConfig: 'tsconfig.json',
          outputPath: `out/${name}`,
          progress: false,
        },
      },
    },
  };
}
const json = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
json(join(ROOT, 'angular.json'), {
  version: 1,
  cli: { analytics: false, cache: { enabled: false } },
  projects,
});
json(join(ROOT, 'tsconfig.json'), {
  compilerOptions: {
    strict: true,
    skipLibCheck: true,
    target: 'ES2022',
    module: 'preserve',
    types: [],
    paths: { 'marauder-ui': ['../ui'] },
  },
  include: ['*/main.ts'],
});

const ng = resolve('node_modules/@angular/cli/bin/ng.js');
const sizes = {};
const waiting = Object.keys(APPS);
await Promise.all(
  Array.from({ length: Math.min(4, availableParallelism()) }, async () => {
    for (let name = waiting.shift(); name; name = waiting.shift()) {
      try {
        await run(process.execPath, [ng, 'build', name], { cwd: ROOT });
      } catch (error) {
        throw new Error(`The app "${name}" does not build:\n${error.stdout}\n${error.stderr}`);
      }
      const folder = join(ROOT, 'out', name, 'browser');
      const files = readdirSync(folder).filter((file) => file.endsWith('.js'));
      const contents = files.map((file) => readFileSync(join(folder, file)));
      sizes[name] = {
        raw: contents.reduce((sum, content) => sum + content.length, 0),
        gzip: contents.reduce((sum, content) => sum + gzipSync(content).length, 0),
      };
    }
  }),
);

// Without Angular itself
const added = {};
for (const name of Object.keys(APPS).slice(1)) {
  added[name] = {
    raw: sizes[name].raw - sizes.empty.raw,
    gzip: sizes[name].gzip - sizes.empty.gzip,
  };
}
const styles = readFileSync('dist/ui/styles.css');
added['styles.css'] = { raw: styles.length, gzip: gzipSync(styles).length };

if (update) json(KNOWN, added);
const known = JSON.parse(readFileSync(KNOWN, 'utf8'));
const kB = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;
console.log(`An empty Angular app: ${kB(sizes.empty.gzip)} gzipped. Added to it by:`);
console.table(
  Object.fromEntries(
    Object.entries(added).map(([name, { raw, gzip }]) => [
      name,
      { minified: kB(raw), gzipped: kB(gzip), before: known[name] ? kB(known[name].gzip) : 'new' },
    ]),
  ),
);
const larger = Object.keys(added).filter(
  (name) => !known[name] || added[name].gzip > known[name].gzip * MARGIN,
);
if (larger.length) {
  console.error(
    `Larger than in ${KNOWN}, or not in it: ${larger.join(', ')}. If it is worth it: npm run size -- --update`,
  );
  process.exit(1);
}
