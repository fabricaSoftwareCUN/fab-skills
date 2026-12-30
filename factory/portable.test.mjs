import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const agentsPath = join(root, 'factory', 'AGENTS.md');
const skillPath = join(root, 'memoria', 'SKILL.md');
const coderPath = join(root, 'factory', 'opencode', 'agents', 'coder.md');
const pluginIndexPath = join(root, 'factory', 'opencode', 'plugins', 'agent-lessons', 'index.ts');
const pluginCorePath = join(root, 'factory', 'opencode', 'plugins', 'agent-lessons', 'core.ts');

// ---------------------------------------------------------------------------
// factory/AGENTS.md — portable standalone Markdown
// ---------------------------------------------------------------------------

const agents = readFileSync(agentsPath, 'utf8');

test('factory/AGENTS.md exists', () => {
  assert.ok(agents.length > 0, 'factory/AGENTS.md must exist');
});

test('factory/AGENTS.md is non-empty', () => {
  assert.ok(agents.trim().length > 0, 'factory/AGENTS.md must not be empty');
});

test('factory/AGENTS.md uses LF line endings', () => {
  assert.ok(!agents.includes('\r'), 'factory/AGENTS.md must use LF, found CR');
});

test('factory/AGENTS.md is self-contained (no Markdown file links)', () => {
  // Matches [text](path) and [text][ref] where path/ref ends with .md
  const mdLink = /\[[^\]]*\]\(([^)]+\.md)\)/gi;
  const mdRef = /\[[^\]]*\]:\s*(\S+\.md)/gi;
  const links = [...agents.matchAll(mdLink)].map((m) => m[1]);
  const refs = [...agents.matchAll(mdRef)].map((m) => m[1]);
  const all = [...links, ...refs];
  assert.deepEqual(all, [], `factory/AGENTS.md must not link to other .md files, found: ${all.join(', ')}`);
});

test('factory/AGENTS.md contains required status keywords', () => {
  for (const kw of ['partial', 'blocked', 'completed', 'MEMORY.md']) {
    assert.ok(
      agents.includes(kw),
      `factory/AGENTS.md must contain '${kw}'`
    );
  }
});

test('factory/AGENTS.md covers explicit authorization for memory', () => {
  assert.match(agents, /servicio de memoria autorizado/i, 'must reference authorized memory service');
  assert.match(agents, /política lo permite/i, 'must mention policy-based permission');
  assert.match(agents, /docs\/MEMORY\.md/, 'must reference docs/MEMORY.md as fallback');
});

test('factory/AGENTS.md covers no-service fallback', () => {
  assert.match(agents, /Sin servicio/i, 'must address absence of memory service');
  assert.match(agents, /entrega la lección en el cierre sin escribir/i, 'must instruct to deliver lesson without writing when service fails');
  assert.match(agents, /prohíbe persistir/i, 'must cover prohibition on persistence');
});

test('factory/AGENTS.md covers resumption instructions', () => {
  assert.match(agents, /Al continuar, confirma el estado actual/i, 'must instruct to confirm current state on resumption');
  assert.match(agents, /completa solo lo pendiente/i, 'must instruct to complete only pending work');
  assert.match(agents, /registro de tareas autorizado/i, 'must reference authorized task registry for transfer');
});

test('factory/AGENTS.md turns repeated review findings into lessons', () => {
  assert.match(agents, /hallazgo de revisión de código como candidato/i, 'a single review finding must stay a candidate');
  assert.match(agents, /etiqueta corta y estable/i, 'findings must carry a stable tag');
  assert.match(agents, /segunda entrega del mismo proyecto/i, 'recurrence within the same project must trigger the lesson');
  assert.match(agents, /regla de lint, prueba o tipo/i, 'deterministic defects must become an automatic check');
  assert.match(agents, /enumera los pendientes y no aprueba/i, 'an incomplete review must not approve');
});

test('factory/AGENTS.md gates review behind deterministic checks', () => {
  assert.match(agents, /Compuerta antes de la revisión/i, 'must define the gate');
  assert.match(agents, /lint, tipos y la prueba puntual/i, 'must name the deterministic checks');
  assert.match(agents, /código de salida/i, 'must require exit codes as evidence');
  assert.match(agents, /La revisión empieza solo con todas en verde/i, 'review must wait for green checks');
  assert.match(agents, /No desactives, omitas ni debilites/i, 'must forbid weakening checks');
});

test('secrets are looked up in the secret store before the environment', () => {
  const secretSkill = readFileSync(join(root, 'secret-discovery', 'SKILL.md'), 'utf8');
  assert.match(agents, /busca primero en el almacén de secretos aprobado/i, 'factory/AGENTS.md must put the store first');
  assert.match(agents, /solo si el proyecto no tiene almacén o el nombre no existe en él/i, 'environment is the fallback');
  assert.match(agents, /denegación del almacén no autoriza a cambiar de origen/i, 'a denial must not trigger the fallback');
  assert.match(secretSkill, /Busca primero en el almacén de secretos/, 'secret-discovery must put the store first');
  assert.match(secretSkill, /denegación del almacén no autoriza a buscar en el entorno/, 'a denial must not trigger the fallback');
});

const learningProtocol = readFileSync(join(root, 'memoria', 'reference', 'learning-protocol.md'), 'utf8');

test('learning-protocol.md defines the review finding lesson key', () => {
  assert.ok(!learningProtocol.includes('\r'), 'learning-protocol.md must use LF, found CR');
  assert.match(learningProtocol, /<proyecto>:lesson-review-<etiqueta>/, 'must define the lesson key for review findings');
  assert.match(learningProtocol, /segunda entrega del mismo proyecto/i, 'must require recurrence before registering');
  assert.match(learningProtocol, /sustituida por esa comprobación/i, 'must retire the lesson once an automatic check exists');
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
// factory/opencode/agents/coder.md — subagent frontmatter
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

test('coder.md denies the server API reachable from Code Mode', () => {
  const fm = coder.slice(4, coder.indexOf('\n---\n', 4));
  assert.match(
    fm,
    /- action: opencode_api\n\s+resource: "\*"\n\s+effect: deny/,
    'frontmatter must deny opencode_api so a subagent cannot create sessions',
  );
  assert.match(fm, /- action: subagent\n\s+resource: "\*"\n\s+effect: deny/, 'frontmatter must deny subagent');
});

test('coder.md runs the gate before the handoff', () => {
  assert.match(coder, /Gate before review/, 'coder.md must define the gate');
  assert.match(coder, /lint and type checks the project defines/, 'must run lint and type checks');
  assert.match(coder, /exit code/, 'must report exit codes');
  assert.match(coder, /report partial, never completed/, 'a failing check must not be reported as completed');
  assert.match(coder, /Do not disable, skip or weaken/, 'must forbid weakening checks');
});

test('the catalog no longer uses the previous directory name', () => {
  for (const [name, text] of [['factory/AGENTS.md', agents], ['coder.md', coder]]) {
    assert.doesNotMatch(text, /harness/i, `${name} must not mention the previous name`);
  }
});

test('coder.md has no install scripts', () => {
  assert.doesNotMatch(coder, /npm install|npx install|pip install|brew install|apt-get|yarn add|pnpm add/i, 'coder.md must not require install scripts');
});

// ---------------------------------------------------------------------------
// factory/opencode/plugins/agent-lessons/index.ts — plugin entry
// ---------------------------------------------------------------------------

const pluginIndex = readFileSync(pluginIndexPath, 'utf8');

test('agent-lessons/index.ts exists and is non-empty', () => {
  assert.ok(pluginIndex.trim().length > 0, 'agent-lessons/index.ts must not be empty');
});

test('agent-lessons/index.ts defines a Plugin with id and setup', () => {
  assert.match(pluginIndex, /Plugin\.define\s*\(/, 'must call Plugin.define');
  assert.match(pluginIndex, /id:\s*['"]agent-lessons['"]/, "must set plugin id to 'agent-lessons'");
  assert.match(pluginIndex, /async\s+setup\s*\(/, 'must define an async setup function');
  assert.match(pluginIndex, /new\s+HooksCore\s*\(/, 'must instantiate HooksCore');
  assert.match(pluginIndex, /core\.register\s*\(/, 'must call core.register');
  assert.match(pluginIndex, /core\.dispose\s*\(/, 'must call core.dispose');
});

test('agent-lessons/index.ts has no install scripts', () => {
  assert.doesNotMatch(pluginIndex, /npm install|npx install|pip install|brew install|apt-get|yarn add|pnpm add/i, 'agent-lessons/index.ts must not require install scripts');
});

// ---------------------------------------------------------------------------
// factory/opencode/plugins/agent-lessons/core.ts — hooks logic
// ---------------------------------------------------------------------------

const pluginCore = readFileSync(pluginCorePath, 'utf8');

test('agent-lessons/core.ts exists and is non-empty', () => {
  assert.ok(pluginCore.trim().length > 0, 'agent-lessons/core.ts must not be empty');
});

test('agent-lessons/core.ts exports HooksCore class', () => {
  assert.match(pluginCore, /export\s+class\s+HooksCore/, 'must export HooksCore class');
  assert.match(pluginCore, /async\s+register\s*\(/, 'must define register method');
  assert.match(pluginCore, /async\s+dispose\s*\(/, 'must define dispose method');
});

test('agent-lessons/core.ts implements tool and session hooks', () => {
  assert.match(pluginCore, /execute\.before/, 'must hook execute.before');
  assert.match(pluginCore, /execute\.after/, 'must hook execute.after');
  assert.match(pluginCore, /session\.hook\s*\(\s*['"]context['"]/, 'must hook session context');
});

test('agent-lessons/core.ts has no install scripts', () => {
  assert.doesNotMatch(pluginCore, /npm install|npx install|pip install|brew install|apt-get|yarn add|pnpm add/i, 'agent-lessons/core.ts must not require install scripts');
});
