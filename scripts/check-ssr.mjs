// Renders every component of the built package on the server, where there is no window, then
// checks in a browser that Angular takes over its HTML (hydration) without an error.
// Run it with: npm run build:lib, then npm run test:ssr (-- Table: only these components).
// A new component is rendered without inputs: give it some in ssr/cases.mjs if it needs them
import '@angular/compiler';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { build } from 'esbuild';
import { availableParallelism } from 'node:os';
import { chromium } from 'playwright';
import { cases, start } from './ssr/app.mjs';

const only = process.argv[2] ?? '';
const queue = cases
  .map((item, index) => ({ ...item, index }))
  .filter(({ name }) => name.includes(only));
if (!queue.length) throw new Error(`No component matches "${only}"`);
const total = queue.length;
const problems = [];
const fail = (item, where, message) =>
  problems.push(`${item.name} (${where}): ${String(message).split('\n').slice(0, 3).join('\n  ')}`);

// 1. On the server, one at a time: the errors go through the console
const log = { ...console };
const pages = [];
for (const item of queue) {
  const errors = [];
  console.log = () => {};
  console.error = (...args) => errors.push(args.map((arg) => arg?.stack ?? arg).join(' '));
  try {
    const html = await renderApplication(
      (context) => start(item, context, [provideServerRendering()]),
      {
        document: '<!doctype html><html><head></head><body><app-root></app-root></body></html>',
        url: 'http://localhost/',
        allowedHosts: ['localhost'],
      },
    );
    // The brand color is in the page, and not in the ones of the other requests
    const color = item.theme?.primary;
    if (
      color
        ? !html.includes(`--m-primary-palette-500:${color};`)
        : html.includes('m-primary-custom')
    )
      errors.push(color ? `The shades of ${color} are missing` : 'Has the color of another page');
    if (!errors.length) pages.push({ item, html });
  } catch (error) {
    errors.push(error?.stack ?? error);
  } finally {
    Object.assign(console, log);
  }
  for (const error of new Set(errors)) fail(item, 'server', error);
}

// 2. In the browser
const { outputFiles } = await build({
  entryPoints: ['scripts/ssr/client.mjs'],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  logLevel: 'error',
});
const client = outputFiles[0].text;
const browser = await chromium.launch();

// One after the other in the same page, as compiling the components takes a few seconds
async function hydrateAll() {
  const page = await browser.newPage();
  let messages = [];
  let hydrated = false;
  page.on('pageerror', (error) => messages.push(error.stack ?? error.message));
  page.on('console', (message) => {
    const text = message.text();
    if (/Angular hydrated [1-9]/.test(text)) hydrated = true;
    // The images are not served here
    if (message.type() === 'error' && !text.startsWith('Failed to load resource'))
      messages.push(text);
    // Hydration problems can be warnings
    if (message.type() === 'warning' && /NG0?5\d\d/.test(text)) messages.push(text);
  });
  await page.route('**/*', (route) =>
    new URL(route.request().url()).pathname === '/'
      ? route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>SSR</title>' })
      : route.fulfill({ status: 404 }),
  );
  await page.goto('http://localhost/');
  await page.addScriptTag({ content: client });
  for (let next = waiting.shift(); next; next = waiting.shift()) {
    const { item, html } = next;
    messages = [];
    hydrated = false;
    try {
      await page.evaluate(([index, html]) => window.hydrate(index, html), [item.index, html]);
    } catch (error) {
      messages.push(error.message);
    }
    // The errors of the console come a little later
    await page.waitForTimeout(50);
    if (!hydrated && !messages.length) messages.push('The HTML of the server was not used');
    for (const message of new Set(messages)) fail(item, 'browser', message);
  }
}

const waiting = [...pages];
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, hydrateAll));
await browser.close();

if (problems.length) {
  console.error(`${problems.length} problems:\n\n${problems.join('\n\n')}`);
  process.exit(1);
}
console.log(`${total} cases rendered on the server and hydrated, without a problem`);
process.exit(0);
