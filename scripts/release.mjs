// Prepares a version: raises it in lib/package.json, and gives its number to the "Unreleased"
// part of CHANGELOG.md. Run it with: npm run release -- minor (or patch, major, 1.2.3).
// It changes these two files only, then says what to do next.
// --notes v1.2.3 (for release.yml): checks that the tag is the version, and writes its changes
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const PACKAGE = 'lib/package.json';
const CHANGELOG = 'CHANGELOG.md';
const read = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const { name, version: current } = JSON.parse(read(PACKAGE));
const changelog = read(CHANGELOG);

// Text under "## 1.2.3 - date", up to the next version
function changesOf(title) {
  const parts = changelog.split(/^## /m).slice(1);
  const part = parts.find((text) => text.split('\n')[0].split(' - ')[0] === title);
  return part?.slice(part.indexOf('\n')).trim() ?? '';
}

const [argument, tag] = process.argv.slice(2);

if (argument === '--notes') {
  if (tag !== `v${current}`) stop(`The tag is ${tag}, but ${PACKAGE} has the version ${current}`);
  const changes = changesOf(current);
  if (!changes) stop(`${CHANGELOG} has nothing for ${current}`);
  console.log(changes);
  process.exit(0);
}

const [major, minor, patch] = current.split('.').map(Number);
const next =
  {
    major: `${major + 1}.0.0`,
    minor: `${major}.${minor + 1}.0`,
    patch: `${major}.${minor}.${patch + 1}`,
  }[argument] ?? argument;
if (!/^\d+\.\d+\.\d+$/.test(next ?? ''))
  stop('Which version? npm run release -- patch, minor, major or 1.2.3');
if (next.localeCompare(current, 'en', { numeric: true }) <= 0)
  stop(`${next} is not after ${current}`);
if (!changesOf('Unreleased'))
  stop(`Write what changes under "## Unreleased" in ${CHANGELOG} first`);

// npm never takes a number twice, even the one of a version removed since: 1.0.0 is such a one
const published = JSON.parse(execSync(`npm view ${name} time --json`, { encoding: 'utf8' }));
if (next in published) {
  stop(`${name} ${next} was already on npm (${published[next].slice(0, 10)}): take another number`);
}

const date = new Date();
const today = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  .map((part) => String(part).padStart(2, '0'))
  .join('-');
writeFileSync(
  CHANGELOG,
  changelog.replace(/^## Unreleased$/m, `## Unreleased\n\n## ${next} - ${today}`),
);
writeFileSync(PACKAGE, read(PACKAGE).replace(`"version": "${current}"`, `"version": "${next}"`));

console.log(`${current} -> ${next}, in ${PACKAGE} and ${CHANGELOG}. Then:

  git commit -am "Release ${next}"
  Merge it into main, and there:
  git tag v${next}
  git push origin v${next}

The tag starts the checks, then the publication on npm and the release on GitHub.`);
