// Runs ng add marauder-ui, from the built package, on new apps kept in memory.
// Run it with: npm run build:lib, then npm run test:ng-add
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';

const angular = resolve('node_modules/@schematics/angular/collection.json');
const runner = new SchematicTestRunner(
  'marauder-ui',
  resolve('dist/ui/schematics/collection.json'),
);
const create = (name, options, tree) => runner.runExternalSchematic(angular, name, options, tree);

async function newApp(options = {}) {
  const workspace = { name: 'test', version: '22.0.0', newProjectRoot: 'projects' };
  const tree = await create('workspace', workspace);
  return create('application', { name: 'shop', skipInstall: true, ...options }, tree);
}
const add = (tree, options = {}) => runner.runSchematic('ng-add', options, tree);
const build = (tree, name = 'shop') =>
  tree.readJson('angular.json').projects[name].architect.build.options;
const css = (name) => `node_modules/marauder-ui/${name}.css`;
const images = { glob: '**/*', input: 'node_modules/marauder-ui/assets', output: '/' };

const tests = {
  async 'adds the styles, the images and provideUi()'() {
    const before = build(await newApp());
    const tree = await add(await newApp());
    assert.deepEqual(build(tree).styles, [css('styles'), ...before.styles]);
    assert.deepEqual(build(tree).assets, [...before.assets, images]);
    const config = tree.readText('projects/shop/src/app/app.config.ts');
    assert.match(config, /import \{ provideUi \} from 'marauder-ui';/);
    assert.match(config, /provideUi\(\{ lang: 'en' \}\)/);
  },
  async 'follows its options, the reset first'() {
    const options = { lang: 'fr', reset: true, utilities: true, images: false };
    const tree = await add(await newApp(), options);
    const names = ['reset', 'montserrat', 'styles', 'utilities'];
    assert.deepEqual(build(tree).styles.slice(0, 4), names.map(css));
    assert.ok(!build(tree).assets.some(({ input }) => input === images.input));
    assert.match(tree.readText('projects/shop/src/app/app.config.ts'), /lang: 'fr'/);
  },
  async 'adds nothing twice'() {
    const once = await add(await newApp());
    const files = () =>
      ['angular.json', 'projects/shop/src/app/app.config.ts'].map((f) => once.readText(f));
    const before = files();
    const twice = await add(once, { lang: 'fr' });
    assert.deepEqual(
      ['angular.json', 'projects/shop/src/app/app.config.ts'].map((f) => twice.readText(f)),
      before,
    );
  },
  async 'works with an NgModule'() {
    const tree = await add(await newApp({ standalone: false }));
    const modules = tree.files.filter((file) => /module\.ts$/.test(file));
    assert.ok(modules.some((file) => tree.readText(file).includes("provideUi({ lang: 'en' })")));
  },
  async 'asks for the app when there are several'() {
    const two = async () =>
      create('application', { name: 'admin', skipInstall: true }, await newApp());
    await assert.rejects(add(await two()), /--project.*shop, admin/);
    const tree = await add(await two(), { project: 'admin' });
    assert.equal(build(tree, 'admin').styles[0], css('styles'));
    assert.notEqual(build(tree, 'shop').styles[0], css('styles'));
  },
};

let failed = 0;
for (const [name, test] of Object.entries(tests)) {
  try {
    await test();
    console.log(`ok      ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAILED  ${name}\n${error.stack}`);
  }
}
if (failed) process.exit(1);
