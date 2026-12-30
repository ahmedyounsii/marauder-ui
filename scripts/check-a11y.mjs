// Opens every story of the static Storybook and checks it with axe, in light and dark mode.
// Run it with: npm run build-storybook, then npm run test:a11y (-- table: only these stories).
// Fails on the problems that are not in a11y-known.json. -- --update writes the ones found in it
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const ROOT = 'storybook-static';
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const args = process.argv.slice(2);
const update = args.includes('--update');
const only = args.find((arg) => !arg.startsWith('--')) ?? '';
const known = JSON.parse(await readFile('scripts/a11y-known.json', 'utf8'));
const axe = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const server = createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname));
  try {
    const content = await readFile(join(ROOT, path));
    response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
    response.end(content);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const { entries } = JSON.parse(await readFile(join(ROOT, 'index.json'), 'utf8'));
const queue = Object.values(entries)
  .filter(({ type, id }) => type === 'story' && id.includes(only))
  .flatMap(({ id }) => ['light', 'dark'].map((mode) => ({ id, mode })));
const total = queue.length;
if (!total) throw new Error(`No story matches "${only}"`);

const browser = await chromium.launch();
const context = await browser.newContext({ reducedMotion: 'reduce' });
const found = new Map();

async function check(page, { id, mode }) {
  // a11y.manual: the addon of Storybook doesn't run axe at the same time
  await page.goto(
    `${base}/iframe.html?id=${id}&viewMode=story&globals=mode:${mode};a11y.manual:!true`,
  );
  await page.waitForFunction(() => document.body.classList.contains('sb-show-main'));
  await page.waitForFunction(() => document.querySelector('#storybook-root')?.childElementCount);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(100);
  await page.evaluate(axe);
  const violations = await page.evaluate(async () => {
    const options = {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'],
      // About whole pages, not components
      rules: {
        region: { enabled: false },
        'page-has-heading-one': { enabled: false },
        'landmark-one-main': { enabled: false },
      },
    };
    const result = await globalThis.axe.run(document.body, options);
    return result.violations.map(({ id, nodes }) => ({
      rule: id,
      nodes: nodes.map(({ target, failureSummary }) => ({
        target: target.join(' '),
        summary: failureSummary.split('\n')[1]?.trim(),
      })),
    }));
  });
  const component = id.split('--')[0];
  for (const { rule, nodes } of violations) {
    const key = `${component} ${rule}`;
    const before = found.get(key) ?? { stories: [], ...nodes[0] };
    before.stories.push(`${id} (${mode})`);
    found.set(key, before);
  }
}

const failed = [];
await Promise.all(
  Array.from({ length: Math.min(6, availableParallelism()) }, async () => {
    let page = await context.newPage();
    for (let story = queue.shift(); story; story = queue.shift()) {
      try {
        await check(page, story);
      } catch (error) {
        failed.push(`${story.id} (${story.mode}): ${error.message.split('\n')[0]}`);
        // It may have crashed
        await page.close();
        page = await context.newPage();
      }
    }
  }),
);
await browser.close();
server.close();

if (update && !only && !failed.length) {
  const keys = Object.fromEntries([...found].sort().map(([key, { summary }]) => [key, summary]));
  await writeFile('scripts/a11y-known.json', `${JSON.stringify(keys, null, 2)}\n`);
  Object.assign(known, keys);
}

const news = [...found].filter(([key]) => !(key in known));
for (const [key, { stories, target, summary }] of news) {
  console.log(`\n✘ ${key}\n  ${target}\n  ${summary}\n  in ${stories.slice(0, 4).join(', ')}`);
}
for (const line of failed) console.log(`\n✘ not checked: ${line}`);
const fixed = only ? [] : Object.keys(known).filter((key) => !found.has(key));
if (fixed.length) console.log(`\nFixed, to remove from a11y-known.json: ${fixed.join(', ')}`);
console.log(
  `\n${total} pages checked, ${news.length} new problems, ${found.size - news.length} known.`,
);
process.exitCode = news.length || failed.length || fixed.length ? 1 : 0;
