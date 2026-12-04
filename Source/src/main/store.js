'use strict';
/**
 * Local persistence: settings and review sessions as JSON files.
 *  - atomic writes (temp file + fsync + rename) with a .bak copy of the previous version
 *  - per-file write queue (no interleaved writes)
 *  - corrupt files fall back to .bak, then to defaults; never crash the app
 *  - "keep history" off → sessions live in memory only
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DEFAULT_SETTINGS = Object.freeze({
  schema: 1,
  theme: 'system', // system | light | dark
  uiLang: null, // null = follow Windows display language (en / ar)
  persona: 'academic',
  questionLang: 'auto', // auto | en | ar
  maxQuestions: 20,
  includeNotes: true,
  timerSeconds: 60,
  timeUpSound: true,
  keepHistory: true,
  onboardingDone: false,
});

const VALID = {
  theme: (v) => ['system', 'light', 'dark'].includes(v),
  uiLang: (v) => v === null || v === 'en' || v === 'ar',
  persona: (v) => ['academic', 'grant', 'investor', 'executive', 'client'].includes(v),
  questionLang: (v) => ['auto', 'en', 'ar'].includes(v),
  maxQuestions: (v) => [10, 20, 30, 50].includes(v),
  includeNotes: (v) => typeof v === 'boolean',
  timerSeconds: (v) => [30, 60, 90, 120, 180].includes(v),
  timeUpSound: (v) => typeof v === 'boolean',
  keepHistory: (v) => typeof v === 'boolean',
  onboardingDone: (v) => typeof v === 'boolean',
};

const queues = new Map();
function enqueue(file, fn) {
  const prev = queues.get(file) || Promise.resolve();
  const next = prev.then(fn, fn);
  queues.set(file, next.catch(() => {}));
  return next;
}

async function atomicWrite(file, data, { backup = true } = {}) {
  return enqueue(file, async () => {
    const directory = path.dirname(path.resolve(file));
    // Windows can reject recursive mkdir on an existing drive or share root.
    if (directory !== path.parse(directory).root) {
      await fs.promises.mkdir(directory, { recursive: true });
    }
    const tmp = `${file}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
    const fh = await fs.promises.open(tmp, 'w');
    try {
      await fh.writeFile(data, 'utf8');
      await fh.sync();
    } finally {
      await fh.close();
    }
    try {
      if (backup) await fs.promises.copyFile(file, `${file}.bak`);
    } catch { /* first write: nothing to back up */ }
    try {
      await fs.promises.rename(tmp, file);
    } catch (e) {
      // Windows can briefly lock a file (antivirus/indexer): retry a few times
      let ok = false;
      for (let i = 0; i < 5 && !ok; i++) {
        await new Promise((r) => setTimeout(r, 60 * (i + 1)));
        try { await fs.promises.rename(tmp, file); ok = true; } catch { /* retry */ }
      }
      if (!ok) {
        await fs.promises.rm(tmp, { force: true }).catch(() => {});
        throw e;
      }
    }
  });
}

function readJsonSafe(file) {
  for (const f of [file, `${file}.bak`]) {
    try {
      const txt = fs.readFileSync(f, 'utf8');
      const obj = JSON.parse(txt);
      if (obj && typeof obj === 'object') return { obj, from: f };
    } catch { /* try next */ }
  }
  return { obj: null, from: null };
}

class Store {
  /** @param {string} baseDir */
  constructor(baseDir, log = { warn() {}, error() {}, info() {} }) {
    this.base = baseDir;
    this.log = log;
    this.settingsFile = path.join(baseDir, 'settings.json');
    this.sessionsDir = path.join(baseDir, 'sessions');
    this.indexFile = path.join(this.sessionsDir, 'index.json');
    this.memory = new Map(); // sessions when history is off (and cache)
    this.settings = this.loadSettings();
    this.index = this.loadIndex();
  }

  /* ------------------------------ settings ------------------------------ */
  loadSettings() {
    const { obj, from } = readJsonSafe(this.settingsFile);
    if (from && from.endsWith('.bak')) this.log.warn('settings restored from backup');
    return Store.sanitizeSettings(obj || {});
  }

  static sanitizeSettings(raw) {
    const s = { ...DEFAULT_SETTINGS };
    for (const k of Object.keys(VALID)) {
      if (raw && Object.prototype.hasOwnProperty.call(raw, k) && VALID[k](raw[k])) s[k] = raw[k];
    }
    return s;
  }

  setSettings(patch) {
    return enqueue(this.sessionsDir, () => this.setSettingsNow(patch));
  }

  async setSettingsNow(patch) {
    const next = { ...this.settings };
    for (const [k, v] of Object.entries(patch || {})) {
      if (Object.hasOwn(VALID, k) && VALID[k](v)) next[k] = v;
    }
    const turnedOffHistory = this.settings.keepHistory && !next.keepHistory;
    const turnedOnHistory = !this.settings.keepHistory && next.keepHistory;
    if (turnedOffHistory) {
      // keep what is open in memory for this run, remove what is on disk
      for (const entry of this.index) {
        const s = this.readSessionFile(entry.id);
        if (s) this.memory.set(s.id, s);
      }
      await this.wipeSessionFiles();
    }
    await atomicWrite(this.settingsFile, JSON.stringify(next, null, 2));
    this.settings = next;
    if (turnedOnHistory) {
      for (const s of this.memory.values()) await this.saveSessionNow(s);
    }
    return next;
  }

  /* ------------------------------ sessions ------------------------------ */
  loadIndex() {
    const { obj } = readJsonSafe(this.indexFile);
    if (obj && Array.isArray(obj.sessions)) return obj.sessions.filter((e) => e && typeof e.id === 'string');
    // rebuild from session files
    const list = [];
    try {
      for (const f of fs.readdirSync(this.sessionsDir)) {
        if (!/^[a-z0-9-]+\.json$/.test(f) || f === 'index.json') continue;
        const { obj: s } = readJsonSafe(path.join(this.sessionsDir, f));
        if (s && s.id) list.push(Store.summary(s));
      }
    } catch { /* no dir yet */ }
    list.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    return list;
  }

  static summary(s) {
    const qs = s.questions || [];
    const active = qs.filter((q) => q.status !== 'dismissed');
    return {
      id: s.id,
      name: s.file ? s.file.name : 'Untitled',
      ext: s.file ? s.file.ext : '',
      persona: s.persona,
      lang: s.lang,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      score: s.report ? s.report.readiness.score : null,
      total: active.length,
      ready: active.filter((q) => q.status === 'ready').length,
      needsWork: active.filter((q) => q.status === 'needs-work').length,
    };
  }

  list() {
    if (!this.settings.keepHistory) {
      return [...this.memory.values()].map(Store.summary).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    }
    return this.index.slice();
  }

  static isId(id) { return typeof id === 'string' && /^[a-z0-9-]{8,64}$/.test(id); }

  readSessionFile(id) {
    if (!Store.isId(id)) return null;
    const { obj } = readJsonSafe(path.join(this.sessionsDir, `${id}.json`));
    return obj && obj.id === id ? obj : null;
  }

  get(id) {
    if (!Store.isId(id)) return null;
    if (this.memory.has(id)) return this.memory.get(id);
    if (!this.settings.keepHistory) return null;
    const s = this.readSessionFile(id);
    if (s) this.memory.set(id, s);
    return s;
  }

  saveSession(s) {
    return enqueue(this.sessionsDir, () => this.saveSessionNow(s));
  }

  async saveSessionNow(s) {
    s.updatedAt = new Date().toISOString();
    this.memory.set(s.id, s);
    if (!this.settings.keepHistory) return s;
    await atomicWrite(path.join(this.sessionsDir, `${s.id}.json`), JSON.stringify(s));
    const sum = Store.summary(s);
    this.index = [sum, ...this.index.filter((e) => e.id !== s.id)].slice(0, 500);
    await atomicWrite(this.indexFile, JSON.stringify({ schema: 1, sessions: this.index }));
    return s;
  }

  deleteSession(id) {
    return enqueue(this.sessionsDir, () => this.deleteSessionNow(id));
  }

  async deleteSessionNow(id) {
    if (!Store.isId(id)) return false;
    if (this.settings.keepHistory) {
      for (const suffix of ['.bak', '']) await fs.promises.rm(path.join(this.sessionsDir, `${id}.json${suffix}`), { force: true });
      const remaining = this.index.filter((e) => e.id !== id);
      await atomicWrite(this.indexFile, JSON.stringify({ schema: 1, sessions: remaining }), { backup: false });
      await fs.promises.rm(this.indexFile + '.bak', { force: true });
      this.index = remaining;
    }
    this.memory.delete(id);
    return true;
  }

  async wipeSessionFiles() {
    await fs.promises.rm(this.sessionsDir, { recursive: true, force: true });
    this.index = [];
  }

  deleteAll() {
    return enqueue(this.sessionsDir, () => this.deleteAllNow());
  }

  async deleteAllNow() {
    await this.wipeSessionFiles();
    this.memory.clear();
  }

  static newId() {
    return `${Date.now().toString(36)}-${crypto.randomBytes(5).toString('hex')}`;
  }
}

module.exports = { Store, DEFAULT_SETTINGS, atomicWrite, readJsonSafe };
