import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const agentsPath = join(root, 'harness', 'AGENTS.md');
const skillPath = join(root, 'memoria', 'SKILL.md');
const coderPath = join(root, 'harness', 'opencode', 'agents', 'coder.md');
const hooksIndexPath = join(root, 'harness', 'opencode', 'plugins', 'hooks', 'index.ts');
const hooksCorePath = join(root, 'harness', 'opencode', 'plugins', 'hooks', 'core.ts');

// ---------------------------------------------------------------------------
// harness/AGENTS.md — portable standalone Markdown
// ---------------------------------------------------------------------------

const agents = readFileSync(agentsPath, 'utf8');

test('harness/AGENTS.md exists', () => {
  assert.ok(agents.length > 0, 'harness/AGENTS.md must exist');
});

test('harness/AGENTS.md is non-empty', () => {
  assert.ok(agents.trim().length > 0, 'harness/AGENTS.md must not be empty');
});

test('harness/AGENTS.md uses LF line endings', () => {
  assert.ok(!agents.includes('\r'), 'harness/AGENTS.md must use LF, found CR');
});

test('harness/AGENTS.md is self-contained (no Markdown file links)', () => {
  // Matches [text](path) and [text][ref] where path/ref ends with .md
  const mdLink = /\[[^\]]*\]\(([^)]+\.md)\)/gi;
  const mdRef = /\[[^\]]*\]:\s*(\S+\.md)/gi;
  const links = [...agents.matchAll(mdLink)].map((m) => m[1]);
  const refs = [...agents.matchAll(mdRef)].map((m) => m[1]);
  const all = [...links, ...refs];
  assert.deepEqual(all, [], `harness/AGENTS.md must not link to other .md files, found: ${all.join(', ')}`);
});

test('harness/AGENTS.md contains required status keywords', () => {
  for (const kw of ['partial', 'blocked', 'completed', 'MEMORY.md']) {
    assert.ok(
      agents.includes(kw),
      `harness/AGENTS.md must contain '${kw}'`
    );
  }
});

test('harness/AGENTS.md covers explicit authorization for memory', () => {
  assert.match(agents, /servicio de memoria autorizado/i, 'must reference authorized memory service');
  assert.match(agents, /política lo permite/i, 'must mention policy-based permission');
  assert.match(agents, /docs\/MEMORY\.md/, 'must reference docs/MEMORY.md as fallback');
});

test('harness/AGENTS.md covers no-service fallback', () => {
  assert.match(agents, /Sin servicio/i, 'must address absence of memory service');
  assert.match(agents, /entrega la lección en el cierre sin escribir/i, 'must instruct to deliver lesson without writing when service fails');
  assert.match(agents, /prohíbe persistir/i, 'must cover prohibition on persistence');
});

test('harness/AGENTS.md covers resumption instructions', () => {
  assert.match(agents, /Al continuar, confirma el estado actual/i, 'must instruct to confirm current state on resumption');
  assert.match(agents, /completa solo lo pendiente/i, 'must instruct to complete only pending work');
  assert.match(agents, /registro de tareas autorizado/i, 'must reference authorized task registry for transfer');
});

// ---------------------------------------------------------------------------
// memoria/SKILL.md — frontmatter + size
// ---------------------------------------------------------------------------

const skill = readFileSync(skillPath, 'utf8');

test('memoria/SKILL.md exists', () => {
  assert.ok(skill.length > 0, 'memoria/SKILL.md must exist');
});

test('memoria/SKILL.md frontmatter has name, description, license', () => {
  assert.ok(skill.startsWith('---\n'), 'memoria/SKILL.md must start with YAML frontmatter');
  const end = skill.indexOf('\n---\n', 4);
  assert.ok(end > 0, 'memoria/SKILL.md must close YAML frontmatter');
  const fm = skill.slice(4, end);
  assert.match(fm, /^name:\s*\S+/m, 'frontmatter must include name');
  assert.match(fm, /^description:\s*\S+/m, 'frontmatter must include description');
  assert.match(fm, /^license:\s*\S+/m, 'frontmatter must include license');
});

test('memoria/SKILL.md is under 500 lines', () => {
  const lines = skill.split('\n').length;
  assert.ok(lines < 500, `memoria/SKILL.md has ${lines} lines, must be < 500`);
});

// ---------------------------------------------------------------------------
// harness/opencode/agents/coder.md — subagent frontmatter
// ---------------------------------------------------------------------------

const coder = readFileSync(coderPath, 'utf8');

test('coder.md exists and is non-empty', () => {
  assert.ok(coder.trim().length > 0, 'coder.md must not be empty');
});

test('coder.md frontmatter has mode: subagent and steps: 75', () => {
  assert.ok(coder.startsWith('---\n'), 'coder.md must start with YAML frontmatter');
  const end = coder.indexOf('\n---\n', 4);
  assert.ok(end > 0, 'coder.md must close YAML frontmatter');
  const fm = coder.slice(4, end);
  assert.match(fm, /^mode:\s*subagent$/m, 'frontmatter must include mode: subagent');
  assert.match(fm, /^steps:\s*75$/m, 'frontmatter must include steps: 75');
});

test('coder.md has no install scripts', () => {
  assert.doesNotMatch(coder, /npm install|npx install|pip install|brew install|apt-get|yarn add|pnpm add/i, 'coder.md must not require install scripts');
});

// ---------------------------------------------------------------------------
// harness/opencode/plugins/hooks/index.ts — plugin entry
// ---------------------------------------------------------------------------

const hooksIndex = readFileSync(hooksIndexPath, 'utf8');

test('hooks/index.ts exists and is non-empty', () => {
  assert.ok(hooksIndex.trim().length > 0, 'hooks/index.ts must not be empty');
});

test('hooks/index.ts defines a Plugin with id and setup', () => {
  assert.match(hooksIndex, /Plugin\.define\s*\(/, 'must call Plugin.define');
  assert.match(hooksIndex, /id:\s*['"]hooks['"]/, "must set plugin id to 'hooks'");
  assert.match(hooksIndex, /async\s+setup\s*\(/, 'must define an async setup function');
  assert.match(hooksIndex, /new\s+HooksCore\s*\(/, 'must instantiate HooksCore');
  assert.match(hooksIndex, /core\.register\s*\(/, 'must call core.register');
  assert.match(hooksIndex, /core\.dispose\s*\(/, 'must call core.dispose');
});

test('hooks/index.ts has no install scripts', () => {
  assert.doesNotMatch(hooksIndex, /npm install|npx install|pip install|brew install|apt-get|yarn add|pnpm add/i, 'hooks/index.ts must not require install scripts');
});

// ---------------------------------------------------------------------------
// harness/opencode/plugins/hooks/core.ts — hooks logic
// ---------------------------------------------------------------------------

const hooksCore = readFileSync(hooksCorePath, 'utf8');

test('hooks/core.ts exists and is non-empty', () => {
  assert.ok(hooksCore.trim().length > 0, 'hooks/core.ts must not be empty');
});

test('hooks/core.ts exports HooksCore class', () => {
  assert.match(hooksCore, /export\s+class\s+HooksCore/, 'must export HooksCore class');
  assert.match(hooksCore, /async\s+register\s*\(/, 'must define register method');
  assert.match(hooksCore, /async\s+dispose\s*\(/, 'must define dispose method');
});

test('hooks/core.ts implements tool and session hooks', () => {
  assert.match(hooksCore, /execute\.before/, 'must hook execute.before');
  assert.match(hooksCore, /execute\.after/, 'must hook execute.after');
  assert.match(hooksCore, /session\.hook\s*\(\s*['"]context['"]/, 'must hook session context');
});

test('hooks/core.ts has no install scripts', () => {
  assert.doesNotMatch(hooksCore, /npm install|npx install|pip install|brew install|apt-get|yarn add|pnpm add/i, 'hooks/core.ts must not require install scripts');
});
