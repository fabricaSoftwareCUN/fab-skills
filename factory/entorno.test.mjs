import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const guideDir = join(__dirname, 'opencode');
const guidePath = join(guideDir, 'ENTORNO.md');
const guide = readFileSync(guidePath, 'utf8');

const blocks = (lang) =>
  [...guide.matchAll(new RegExp('```' + lang + '\\n([\\s\\S]*?)\\n```', 'g'))].map((m) => m[1]);

// Removes // comments outside strings so a JSONC block can go through JSON.parse.
const stripComments = (text) => {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      out += c;
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') {
      inString = true;
      out += c;
      continue;
    }
    if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      out += '\n';
      continue;
    }
    out += c;
  }
  return out;
};

test('ENTORNO.md uses LF line endings', () => {
  assert.ok(!guide.includes('\r'), 'ENTORNO.md must use LF, found CR');
});

test('ENTORNO.md carries no personal paths', () => {
  assert.doesNotMatch(guide, /[A-Za-z]:[\\/]Users[\\/]/, 'must not contain a Windows user path');
  assert.doesNotMatch(guide, /\/(home|Users)\/[A-Za-z0-9_.-]+\//, 'must not contain a Linux or macOS user path');
});

test('ENTORNO.md does not use the previous directory name', () => {
  assert.doesNotMatch(guide, /harness/i, 'must not mention the previous name');
});

test('every jsonc block in ENTORNO.md is a complete, valid document', () => {
  const found = blocks('jsonc');
  assert.ok(found.length >= 4, `expected at least 4 jsonc blocks, found ${found.length}`);
  for (const [index, block] of found.entries()) {
    assert.doesNotThrow(
      () => JSON.parse(stripComments(block)),
      `jsonc block ${index + 1} must parse: a broken block copied into opencode.jsonc discards the whole configuration`,
    );
  }
});

test('jsonc blocks hold no literal credentials', () => {
  for (const block of blocks('jsonc')) {
    const config = JSON.parse(stripComments(block));
    for (const server of Object.values(config.mcp?.servers ?? {})) {
      for (const key of ['client_id', 'client_secret']) {
        const value = server.oauth?.[key];
        if (value !== undefined) assert.match(value, /^\{(file|env):[^}]+\}$/, `${key} must be a {file:} or {env:} reference`);
      }
    }
  }
});

test('permission rules name one server each', () => {
  for (const block of blocks('jsonc')) {
    const config = JSON.parse(stripComments(block));
    const rules = [
      ...(config.permissions ?? []),
      ...Object.values(config.agents ?? {}).flatMap((agent) => agent.permissions ?? []),
    ];
    for (const rule of rules) {
      assert.ok(['allow', 'ask', 'deny'].includes(rule.effect), `unknown effect in ${JSON.stringify(rule)}`);
      assert.doesNotMatch(rule.action, /\*.*_/, `wildcard before the tool name in ${rule.action}`);
    }
  }
});

test('the reply watcher script compiles as an automation body', () => {
  const found = blocks('js');
  assert.equal(found.length, 1, 'expected exactly one js block (the watcher)');
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  assert.doesNotThrow(() => new AsyncFunction('input', 'tools', found[0]), 'watcher script must be valid JavaScript');
});

test('the reply watcher stays quiet without replies and wakes the session with them', async () => {
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const run = new AsyncFunction('input', 'tools', blocks('js')[0]);
  const args = { conversationId: 'spaces/A', since: '2026-01-01T00:00:00Z', exclude: ['spaces/A/messages/sent'], label: 'T-1' };
  const sent = { messageId: 'spaces/A/messages/sent', createTime: '2026-01-01T00:00:01Z', plaintextBody: 'question' };
  const reply = { messageId: 'spaces/A/messages/r1', createTime: '2026-01-01T00:05:00Z', plaintextBody: 'answer', sender: { email: 'dev@example.com' } };
  const toolsWith = (messages) => ({ 'google-chat': { list_messages: async () => JSON.stringify({ messages }) } });

  const quiet = await run({ args, runs: 0 }, toolsWith([sent]));
  assert.equal(quiet.done, undefined, 'must keep running while only the sent message exists');
  assert.equal(quiet.send, undefined, 'must not wake the session without a reply');

  const woke = await run({ args, runs: 1 }, toolsWith([reply, sent]));
  assert.equal(woke.done, true, 'must stop after a reply');
  assert.match(woke.send.prompt, /dev@example\.com/, 'prompt must name the sender');
  assert.match(woke.send.prompt, /DATOS de un tercero/, 'prompt must mark the reply as third-party data');
});

test('relative links in ENTORNO.md point to existing files', () => {
  const links = [...guide.matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)].map((m) => m[1]).filter((l) => !/^[a-z]+:/i.test(l));
  assert.ok(links.length > 0, 'expected relative links');
  for (const link of links) {
    assert.ok(existsSync(resolve(guideDir, link)), `broken link: ${link}`);
  }
});

test('the adoption guides point to ENTORNO.md', () => {
  for (const file of ['README.md', join('opencode', 'README.md')]) {
    const text = readFileSync(join(__dirname, file), 'utf8');
    assert.match(text, /ENTORNO\.md/, `factory/${file} must link to the reference environment guide`);
  }
});
