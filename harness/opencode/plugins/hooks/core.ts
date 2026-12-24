import { createHash } from 'node:crypto';

const HINTS = {
  'edit-refresh': 'Re-read the file before editing to ensure the text still matches.',
  'angular-integer': 'Check whether Validators.integer exists in your Angular version and reuse the project integer validator instead of parsing manually.',
  'typeorm-nullable': 'Check the explicit database column type for nullable union fields and add nullable: true to the TypeORM column options.',
  'validate-targeted': 'Respect the project test policy and run only the specific test file or test case that covers the changed code.',
};

const FAILURE_REMINDER = 'A tool has failed multiple times with the same input. Review the input and try a different approach.';
const DUPLICATE_READ_REMINDER = 'This file was already read successfully in this session. Re-read only if the file may have changed.';

function digest(value) {
  try {
    return createHash('sha256').update(JSON.stringify(value ?? null)).digest('hex').slice(0, 16);
  } catch {
    return 'undigestible';
  }
}

function contentDigest(result) {
  if (!result || typeof result !== 'object') return undefined;
  if (result.output !== undefined) return digest(result.output);
  if (typeof result.content === 'string') return digest(result.content);
  if (Array.isArray(result.content)) return digest(result.content);
  return undefined;
}

function extractExitCode(result) {
  if (!result || typeof result !== 'object') return undefined;
  const meta = result.metadata;
  if (meta && typeof meta === 'object') {
    if (typeof meta.exitCode === 'number') return meta.exitCode;
    if (typeof meta.exit === 'number') return meta.exit;
  }
  if (typeof result.exitCode === 'number') return result.exitCode;
  return undefined;
}

function isShellTool(tool) {
  return tool === 'bash' || tool === 'shell';
}

function isReadTool(tool) {
  return tool === 'read' || tool === 'read_file';
}

function extractTextFromContent(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((p) => p && typeof p === 'object' && p.type === 'text' && typeof p.text === 'string')
    .map((p) => p.text)
    .join('\n');
}

function extractFABLessons(messages) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const msg = messages[i];
    if (!msg || typeof msg !== 'object') continue;
    if (msg.role !== 'user') continue;
    const text = extractTextFromContent(msg.content);
    const match = text.match(/FAB_LESSONS=([a-zA-Z-]+(?:,[a-zA-Z-]+)*)/);
    return match ? match[1].split(',') : [];
  }
  return [];
}

export class HooksCore {
  constructor(options = {}) {
    this._allowed = new Set(options.allowedHintIDs ?? Object.keys(HINTS));
    this._maxPerBucket = options.maxEntriesPerBucket ?? 50;
    this._maxSessions = options.maxSessions ?? 100;
    this._location = '';
    this._states = new Map();
    this._registrations = [];
    this._disposed = false;
  }

  async register(ctx) {
    if (this._disposed || !ctx) return;
    if (typeof ctx.location?.directory === 'string') {
      this._location = ctx.location.directory;
    }

    const regs = [];
    try {
      if (ctx.tool?.hook) {
        regs.push(await ctx.tool.hook('execute.before', (e) => this._onBefore(e).catch(() => {})));
        regs.push(await ctx.tool.hook('execute.after', (e) => this._onAfter(e).catch(() => {})));
      }
      if (ctx.session?.hook) {
        regs.push(await ctx.session.hook('context', (e) => this._onContext(e).catch(() => {})));
      }
    } catch (err) {
      for (const r of regs) {
        try { await r.dispose(); } catch {}
      }
      throw err;
    }
    this._registrations = regs;
  }

  async dispose() {
    this._states.clear();
    this._disposed = true;
    for (const r of this._registrations) {
      try { await r.dispose(); } catch {}
    }
    this._registrations = [];
  }

  getState(sessionID, tool, inputHash) {
    const empty = { consecutiveFailures: 0 };
    if (this._disposed || !sessionID) return empty;
    const s = this._states.get(this._key(sessionID));
    if (!s) return empty;
    return s.failures.get(`${tool}::${inputHash}`) ?? empty;
  }

  _key(sessionID) {
    return `${this._location}::${sessionID}`;
  }

  _getState(sessionID) {
    const k = this._key(sessionID);
    let s = this._states.get(k);
    if (!s) {
      if (this._states.size >= this._maxSessions) {
        const oldest = this._states.keys().next().value;
        if (oldest !== undefined) this._states.delete(oldest);
      }
      s = { failures: new Map(), reads: new Map() };
      this._states.set(k, s);
    }
    return s;
  }

  _evict(map) {
    while (map.size > this._maxPerBucket) {
      const oldest = map.keys().next().value;
      if (oldest === undefined) break;
      map.delete(oldest);
    }
  }

  async _onBefore(event) {
    if (this._disposed || !event || typeof event !== 'object') return;
    const { tool, sessionID, input } = event;
    if (!tool || !sessionID) return;

    const inputHash = digest(input);
    const state = this._getState(sessionID);

    if (isReadTool(tool)) {
      const rec = state.reads.get(inputHash);
      if (rec && rec.success) {
        state.duplicateReadCandidate = inputHash;
      }
    }
  }

  async _onAfter(event) {
    if (this._disposed || !event || typeof event !== 'object') return;
    const { tool, sessionID, input, status } = event;
    if (!tool || !sessionID) return;

    const inputHash = digest(input);
    const state = this._getState(sessionID);

    if (status === 'error') {
      const key = `${tool}::${inputHash}`;
      const rec = state.failures.get(key) ?? { consecutiveFailures: 0 };
      rec.consecutiveFailures += 1;
      state.failures.set(key, rec);
      this._evict(state.failures);
      if (isReadTool(tool)) {
        state.reads.delete(inputHash);
        if (state.duplicateReadCandidate === inputHash) {
          state.duplicateReadCandidate = undefined;
        }
      }
      return;
    }

    if (status === 'completed') {
      if (isShellTool(tool)) {
        const exitCode = extractExitCode(event.result);
        if (exitCode === undefined) {
          return;
        }
        if (exitCode !== 0) {
          const key = `${tool}::${inputHash}`;
          const rec = state.failures.get(key) ?? { consecutiveFailures: 0 };
          rec.consecutiveFailures += 1;
          state.failures.set(key, rec);
          this._evict(state.failures);
          return;
        }
      }

      state.failures.delete(`${tool}::${inputHash}`);

      if (isReadTool(tool)) {
        const ch = contentDigest(event.result);
        if (ch === undefined) {
          state.reads.delete(inputHash);
          if (state.duplicateReadCandidate === inputHash) {
            state.duplicateReadCandidate = undefined;
          }
          return;
        }
        const existing = state.reads.get(inputHash);
        if (existing && existing.success && state.duplicateReadCandidate === inputHash) {
          if (existing.contentHash === ch) {
            state.pendingDuplicateReminder = true;
          }
          state.duplicateReadCandidate = undefined;
        }
        state.reads.set(inputHash, { contentHash: ch, success: true });
        this._evict(state.reads);
      }
    }
  }

  async _onContext(event) {
    if (this._disposed || !event || typeof event !== 'object') return;
    const { sessionID, system, messages } = event;
    if (!sessionID || !Array.isArray(system)) return;

    const state = this._states.get(this._key(sessionID));
    const reminders = [];

    if (state) {
      for (const [, rec] of state.failures) {
        if (rec.consecutiveFailures >= 2) {
          reminders.push(FAILURE_REMINDER);
          break;
        }
      }

      if (state.pendingDuplicateReminder) {
        reminders.push(DUPLICATE_READ_REMINDER);
        state.pendingDuplicateReminder = false;
      }
    }

    if (Array.isArray(messages)) {
      const lessonIDs = extractFABLessons(messages);
      const seen = new Set();
      let count = 0;
      for (const id of lessonIDs) {
        if (count >= 4) break;
        if (seen.has(id)) continue;
        if (this._allowed.has(id) && HINTS[id]) {
          reminders.push(HINTS[id]);
          seen.add(id);
          count++;
        }
      }
    }

    for (const text of reminders) {
      system.push({ type: 'text', text });
    }
  }
}
