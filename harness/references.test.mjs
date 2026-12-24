import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const schema = JSON.parse(readFileSync(join(root, 'specs/plane-secrets/contracts/reference.schema.json'), 'utf8'));
const agents = readFileSync(join(root, 'harness/AGENTS.md'), 'utf8');

const UUID = '550e8400-e29b-41d4-a716-446655440000';
const UUID2 = '660e8400-e29b-41d4-a716-446655440001';
const NOW = '2026-12-23T10:00:00Z';

// --- helpers ----------------------------------------------------------------

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

const resolve = (p) => {
  if (!p) return p;
  if (p.$ref) {
    const path = p.$ref.replace(/^#\//, '').split('/');
    return path.reduce((o, k) => o?.[k], schema);
  }
  return p;
};

const isCanonicalUtc = (v) => {
  if (typeof v !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(v)) return false;
  const d = new Date(v);
  return !Number.isNaN(d.getTime()) && d.toISOString().replace('.000', '') === v;
};

const checkValue = (v, p) => {
  if (typeof v !== 'string') return false;
  if (p.enum) return p.enum.includes(v);
  if (p.format === 'date-time') return isCanonicalUtc(v);
  if (p.format === 'uuid') return UUID_RE.test(v);
  if (p.pattern) return new RegExp(p.pattern).test(v);
  return true;
};

function validate(rec) {
  const errs = [];
  for (const k of Object.keys(rec)) {
    if (!Object.hasOwn(schema.properties, k)) errs.push(`extra:${k}`);
  }
  for (const k of schema.required) {
    if (!Object.hasOwn(rec, k)) errs.push(`missing:${k}`);
  }
  for (const [k, v] of Object.entries(rec)) {
    const p = resolve(schema.properties[k]);
    if (p && p.type === 'string' && !checkValue(v, p)) errs.push(`bad:${k}`);
  }
  const matches = schema.oneOf.filter(v => {
    if (v.properties?.kind?.const && rec.kind !== v.properties.kind.const) return false;
    if (v.properties?.provider?.const && rec.provider !== v.properties.provider.const) return false;
    if ((v.required || []).some(f => !Object.hasOwn(rec, f))) return false;
    if (Object.keys(rec).length > (v.maxProperties ?? Infinity)) return false;
    return true;
  });
  if (matches.length !== 1) errs.push('oneOf');
  return errs;
}

// --- fixtures ---------------------------------------------------------------

const valid = {
  'access/environment': { repository: 'acme/payments-api', kind: 'access', verifiedAt: NOW, provider: 'environment', variable: 'DATABASE_URL', environment: 'dev' },
  'access/infisical':   { repository: 'acme/payments-api', kind: 'access', verifiedAt: NOW, provider: 'infisical', variable: 'STRIPE_KEY', storeProject: UUID, environment: 'production', path: '/secrets/payments' },
  'project':            { repository: 'acme/payments-api', kind: 'project', verifiedAt: NOW, workspace: 'acme-ws', project_id: UUID, identifier: 'payments-api' },
  'task':               { repository: 'acme/payments-api', kind: 'task', verifiedAt: NOW, workspace: 'acme-ws', project_id: UUID, identifier: 'payments-api', work_item_id: UUID2, key: 'PAY-123' },
};

const invalid = [
  ['extra credential field',    { ...valid['access/environment'], token: 'dummy' }],
  ['extra constructor field',   { ...valid['access/environment'], constructor: 'dummy' }],
  ['missing variable',          (({ variable, ...r }) => r)(valid['access/environment'])],
  ['missing environment (env)', (({ environment, ...r }) => r)(valid['access/environment'])],
  ['missing environment (infisical)', (({ environment, ...r }) => r)(valid['access/infisical'])],
  ['missing storeProject',      (({ storeProject, ...r }) => r)(valid['access/infisical'])],
  ['missing identifier',        (({ identifier, ...r }) => r)(valid['project'])],
  ['missing key',               (({ key, ...r }) => r)(valid['task'])],
  ['missing repository',        (({ repository, ...r }) => r)(valid['access/environment'])],
  ['missing verifiedAt',        (({ verifiedAt, ...r }) => r)(valid['access/environment'])],
  ['mixed env+infisical',       { ...valid['access/environment'], storeProject: UUID, path: '/x' }],
  ['mixed project+access',      { ...valid['project'], provider: 'environment', variable: 'API_KEY', environment: 'dev' }],
  ['bad UUID storeProject',     { ...valid['access/infisical'], storeProject: 'not-a-uuid' }],
  ['bad UUID project_id',       { ...valid['project'], project_id: '550e8400-e29b-41d4-a716' }],
  ['bad UUID work_item_id',     { ...valid['task'], work_item_id: 'xyz-123' }],
  ['malformed UUID dashes',     { ...valid['access/infisical'], storeProject: '550e840-0e29b-41d4-a716-446655440000' }],
  ['bad path no slash',         { ...valid['access/infisical'], path: 'secrets/pay' }],
  ['bad path trailing slash',   { ...valid['access/infisical'], path: '/secrets/pay/' }],
  ['bad path empty segment',    { ...valid['access/infisical'], path: '/secrets//pay' }],
  ['bad repository',            { ...valid['access/environment'], repository: 'no-slash' }],
  ['bad key format',            { ...valid['task'], key: 'PAY123' }],
  ['bad variable name',         { ...valid['access/environment'], variable: '1INVALID' }],
  ['bad environment name',      { ...valid['access/infisical'], environment: 'prod env' }],
  ['verifiedAt missing tz',     { ...valid['access/environment'], verifiedAt: '2026-12-23T10:00:00' }],
  ['verifiedAt invalid date',   { ...valid['access/environment'], verifiedAt: '2026-02-30T10:00:00Z' }],
  ['verifiedAt with millis',    { ...valid['access/environment'], verifiedAt: '2026-12-23T10:00:00.000Z' }],
  ['non-text repository',       { ...valid['access/environment'], repository: 42 }],
  ['non-text variable',         { ...valid['access/environment'], variable: true }],
];

// --- tests ------------------------------------------------------------------

for (const [name, rec] of Object.entries(valid)) {
  test(`valid: ${name}`, () => assert.deepEqual(validate(rec), []));
}

for (const [name, rec] of invalid) {
  test(`invalid: ${name}`, () => assert.ok(validate(rec).length > 0, `expected errors for ${name}`));
}

test('explicit extra:token error', () => {
  const errs = validate({ ...valid['access/environment'], token: 'dummy' });
  assert.ok(errs.includes('extra:token'), `expected extra:token, got: ${errs.join(', ')}`);
});

test('explicit extra:constructor error', () => {
  const errs = validate({ ...valid['access/environment'], constructor: 'dummy' });
  assert.ok(errs.includes('extra:constructor'), `expected extra:constructor, got: ${errs.join(', ')}`);
});

test('access/environment with environment prod is valid', () => {
  assert.deepEqual(validate({ ...valid['access/environment'], environment: 'production' }), []);
});

test('root path / is valid for infisical', () => {
  assert.deepEqual(validate({ ...valid['access/infisical'], path: '/' }), []);
});

test('schema structure', () => {
  assert.equal(schema.type, 'object');
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(schema.required, ['repository', 'kind', 'verifiedAt']);
  assert.equal(schema.oneOf.length, 4);
  for (const p of ['repository','kind','verifiedAt','provider','variable','storeProject','environment','path','workspace','project_id','identifier','work_item_id','key']) {
    assert.ok(Object.hasOwn(schema.properties, p), `missing property ${p}`);
  }
  assert.equal(schema.$defs.id.format, 'uuid');
  assert.ok(schema.$defs.name.pattern);
});

test('variant constraints', () => {
  for (const v of schema.oneOf) {
    assert.ok(v.maxProperties, 'variant must set maxProperties');
    assert.ok(Array.isArray(v.required), 'variant must set required');
  }
});

// --- institutional instruction checks ---------------------------------------

test('harness/AGENTS.md covers principal, verification, no credential delegation', () => {
  assert.match(agents, /agente principal/, 'must mention principal agent');
  assert.match(agents, /comprobación puntual/, 'must mention targeted verification');
  assert.match(agents, /Nunca registres valores secretos/, 'must forbid recording secret values');
  assert.match(agents, /no pidas valores en el chat/i, 'must forbid asking secrets in chat');
  assert.match(agents, /ni pases secretos a subagentes/i, 'must forbid passing secrets to subagents');
  assert.match(agents, /completed|partial|blocked/, 'must report status');
});
