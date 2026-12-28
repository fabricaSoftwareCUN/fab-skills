import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(root, ...parts), 'utf8');

// A skill is a first-level folder with a SKILL.md. `_template` is the local
// scaffold and is not distributed.
const skills = readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.') && !entry.name.startsWith('_'))
  .filter((entry) => existsSync(join(root, entry.name, 'SKILL.md')))
  .map((entry) => entry.name)
  .sort();

const readme = read('README.md');
const repoAgents = read('AGENTS.md');

function frontmatter(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  return match ? match[1] : null;
}

// Value of a top-level key, including folded or indented continuation lines.
function field(block, key) {
  const lines = block.split('\n');
  const start = lines.findIndex((line) => line.startsWith(`${key}:`));
  if (start < 0) return null;
  const value = [lines[start].slice(key.length + 1)];
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line)) break;
    value.push(line);
  }
  return value.join('\n').replace(/^\s*[>|][+-]?\s*\n/, '').trim().replace(/^(['"])([\s\S]*)\1$/, '$2');
}

test('the catalog has skills', () => {
  assert.ok(skills.length > 0, 'no skill folders found');
});

for (const name of skills) {
  const text = read(name, 'SKILL.md');
  const block = frontmatter(text);

  test(`${name}: frontmatter has a matching name, a description and the MIT license`, () => {
    assert.ok(block, 'SKILL.md must start with a YAML frontmatter block');
    assert.equal(field(block, 'name'), name, 'name must match the folder');
    const description = field(block, 'description');
    assert.ok(description, 'description must not be empty');
    assert.ok(description.length <= 1024, `description has ${description.length} characters (max 1024)`);
    assert.equal(field(block, 'license'), 'MIT');
  });

  test(`${name}: SKILL.md has at most 500 lines`, () => {
    assert.ok(text.split('\n').length <= 500);
  });

  test(`${name}: references live in reference/ (singular)`, () => {
    assert.ok(!existsSync(join(root, name, 'references')), 'use reference/, not references/');
  });

  test(`${name}: listed in README.md and AGENTS.md`, () => {
    assert.ok(readme.includes(`](./${name}/)`), 'missing from the README skills table');
    assert.ok(readme.includes(`  ${name}/`), 'missing from the README structure tree');
    assert.ok(repoAgents.includes(`\`${name}\``), 'missing from the AGENTS.md skill list');
  });
}

test('README.md structure tree lists the non-skill folders', () => {
  for (const entry of ['.github/', 'factory/', '_template/', 'specs/']) {
    assert.ok(readme.includes(`  ${entry}`), `${entry} missing from the structure tree`);
  }
});

// Windows and Linux: every text file is checked out with LF, and shell
// examples in the top-level guides offer a PowerShell form next to the POSIX one.
const textExtensions = new Set(['.md', '.mjs', '.js', '.ts', '.json', '.yml', '.yaml', '.py', '.html', '.txt']);

function textFiles(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...textFiles(path));
    else if (textExtensions.has(extname(entry.name)) || entry.name.startsWith('.git')) found.push(path);
  }
  return found;
}

test('text files use LF line endings', () => {
  const withCarriageReturn = textFiles(root).filter((path) => readFileSync(path).includes(13));
  assert.deepEqual(withCarriageReturn.map((path) => path.slice(root.length + 1)), []);
});

test('README.md gives PowerShell forms for its POSIX-only commands', () => {
  assert.match(readme, /Invoke-WebRequest/, 'downloads need a PowerShell form');
  assert.match(readme, /Copy-Item -Recurse/, 'copying the template needs a PowerShell form');
});
