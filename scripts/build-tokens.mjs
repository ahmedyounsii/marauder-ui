// Lists the CSS variables of the package for the "Component tokens" page of Storybook: the ones of
// each component, from its styles, and the global ones, from src/app/themes. Run it with:
// npm run tokens. -- --check only fails when the list is not up to date
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';

const OUTPUT = 'src/app/themes/tokens.json';
const THEMES = 'src/app/themes';
// Git can change the line endings on Windows
const read = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const clean = (text) => text.replace(/\s+/g, ' ').trim();

// Every --m-* set in a piece of SCSS, with the selectors around it. A comment after an
// empty line is the title of the lines under it, until the next empty line or comment. Without the empty
// line, it is for the next variable and the ones named after it (--m-btn-accent, --m-btn-accent-hover).
// At the end of a line, it is for this one only
function readVariables(scss) {
  const found = [];
  const blocks = [];
  const parts =
    /(?<comment>\/\*[\s\S]*?\*\/|(?<!:)\/\/[^\n]*)|(?<string>"[^"\n]*"|'[^'\n]*')|(?<interpolation>#\{[^}]*\})|(?<empty>\n[ \t]*(?=\n))|(?<mark>[{};])|[\s\S]/g;
  let text = '';
  let comment = '';
  let title = false; // The comment comes after an empty line
  let empty = false;
  let first = ''; // First variable under the comment
  let depth = 0; // Of the parentheses: url(data:...;...) has a ; that ends nothing
  let last = null; // Variable that ended on this line
  let lastComment = false;
  const end = () => {
    const match = clean(text).match(/^(--m-[\w-]+)\s*:\s*(.+)$/);
    text = '';
    last = null;
    if (!match) return;
    const [, name, value] = match;
    first ||= name;
    if (!title && !name.startsWith(first)) comment = '';
    last = { name, value, selectors: [...blocks], comment };
    found.push(last);
  };
  for (const { 0: part, groups } of scss.matchAll(parts)) {
    if (groups.comment) {
      const content = clean(
        part.startsWith('//') ? part.slice(2) : part.slice(2, -2).replace(/^\s*\*(?!\/)/gm, ''),
      );
      if (last) last.comment = content;
      // Several // in a row are one comment
      else if (part.startsWith('//') && lastComment) comment += ` ${content}`;
      else {
        comment = content;
        title = empty;
        first = '';
      }
      lastComment = !last && part.startsWith('//');
      continue;
    }
    if (part.trim()) lastComment = empty = false;
    if (groups.empty) {
      empty = true;
      comment = '';
      last = null;
    } else if (part === '\n') {
      last = null;
      text += part;
    } else if (groups.mark === '{') {
      blocks.push(clean(text));
      text = comment = '';
      last = null;
    } else if (groups.mark === '}') {
      end();
      last = null;
      blocks.pop();
      comment = '';
    } else if (groups.mark === ';' && depth <= 0) {
      end();
    } else {
      if (part === '(') depth++;
      if (part === ')') depth--;
      text += part;
    }
  }
  return found.filter(({ name }) => !name.startsWith('--m-_'));
}

// ':where(:host(.sm))' gives '.sm', ':where(:host)' gives ''. null: not on the component itself
function hostState(selectors) {
  const states = [];
  for (const selector of selectors) {
    if (selector.startsWith('@')) states.push(selector);
    else if (/^(:where\()?\s*:host\b[^ >+~]*(\s*,\s*:host\b[^ >+~]*)*\s*\)?$/.test(selector)) {
      const all = [...selector.matchAll(/:host(?:\(((?:[^()]|\([^()]*\))*)\))?/g)];
      states.push(
        all
          .map(([, state]) => state ?? '')
          .filter(Boolean)
          .join(', '),
      );
    } else return null;
  }
  return states.filter(Boolean).join(' ');
}

// { selector, styles } of each @Component of a file
function readComponents(file) {
  const source = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true);
  const components = [];
  for (const node of source.statements) {
    if (!ts.isClassDeclaration(node)) continue;
    for (const { expression: call } of ts.getDecorators(node) ?? []) {
      if (!ts.isCallExpression(call) || call.expression.getText() !== 'Component') continue;
      const fields = new Map(
        call.arguments[0].properties.map((field) => [field.name?.getText(), field.initializer]),
      );
      const texts = (name) => {
        const value = fields.get(name);
        if (!value) return [];
        const items = ts.isArrayLiteralExpression(value) ? [...value.elements] : [value];
        return items.map((item) => {
          if (ts.isStringLiteralLike(item)) return item.text;
          throw new Error(`${file}: ${name} must be plain texts, to read the variables in it`);
        });
      };
      const files = [...texts('styleUrl'), ...texts('styleUrls')];
      components.push({
        selector: texts('selector')[0] ?? '',
        styles: [...files.map((url) => read(join(dirname(file), url))), ...texts('styles')],
      });
    }
  }
  return components;
}

function componentTokens() {
  const files = ['components', 'shared']
    .flatMap((folder) =>
      readdirSync(`src/app/${folder}`, { recursive: true }).map(
        (file) => `src/app/${folder}/${file.replaceAll('\\', '/')}`,
      ),
    )
    .filter((file) => file.endsWith('.ts') && !/\.(stories|spec|d)\.ts$/.test(file));
  const groups = [];
  for (const { selector, styles } of files.flatMap(readComponents)) {
    const tokens = new Map();
    const states = [];
    for (const { name, value, comment, selectors } of styles.flatMap(readVariables)) {
      const state = hostState(selectors);
      // Variables of another component, set inside this one
      if (state === null) continue;
      if (state) states.push({ name, state, value, comment });
      else tokens.set(name, { name, value, ...(comment && { comment }) });
    }
    for (const { name, state, value, comment } of states) {
      // Only set in some states
      if (!tokens.has(name)) tokens.set(name, { name, value: '', ...(comment && { comment }) });
      (tokens.get(name).states ??= {})[state] = value;
    }
    if (tokens.size) groups.push({ name: selector, tokens: [...tokens.values()] });
  }
  return groups.sort((a, b) => (a.name < b.name ? -1 : 1));
}

// The :root of the themes, in light mode. A palette is one line, as its shades are on another page
function globalTokens() {
  const tokens = new Map();
  for (const file of readdirSync(THEMES)
    .filter((name) => name.endsWith('.scss'))
    .sort()) {
    for (const { name, value, comment, selectors } of readVariables(read(join(THEMES, file)))) {
      if (!selectors.every((selector) => selector.split(',')[0].trim() === ':root')) continue;
      const [, palette] = name.match(/^(--m-[a-z]+)-\d+$/) ?? [];
      if (/^--m-(primary|surface)-palette-/.test(name)) continue;
      if (palette && value.startsWith('#')) {
        const first = tokens.get(`${palette}-*`)?.value.split(' … ')[0] ?? value;
        tokens.set(`${palette}-*`, { name: `${palette}-*`, value: `${first} … ${value}` });
      } else tokens.set(name, { name, value, ...(comment && { comment }) });
    }
  }
  return [...tokens.values()];
}

const groups = [{ name: ':root', tokens: globalTokens() }, ...componentTokens()];
// One variable per line, to read the changes in git
const lines = groups.map(
  ({ name, tokens }) =>
    `  {\n    "name": ${JSON.stringify(name)},\n    "tokens": [\n${tokens.map((token) => `      ${JSON.stringify(token)}`).join(',\n')}\n    ]\n  }`,
);
const json = `[\n${lines.join(',\n')}\n]\n`;
const count = groups.reduce((sum, { tokens }) => sum + tokens.length, 0);

if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = read(OUTPUT);
  } catch {}
  if (current !== json) {
    console.error(`${OUTPUT} is not up to date. Write it with: npm run tokens`);
    process.exit(1);
  }
  console.log(`${OUTPUT} is up to date: ${count} variables`);
} else {
  writeFileSync(OUTPUT, json);
  console.log(`${count} variables of ${groups.length - 1} components in ${OUTPUT}`);
}
