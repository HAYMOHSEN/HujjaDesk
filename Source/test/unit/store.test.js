'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Store, DEFAULT_SETTINGS, atomicWrite } = require('../../src/main/store');
const sessions = require('../../src/main/sessions');
const { runJob } = require('../../src/core/job');
const { buildReportHtml } = require('../../src/core/report-html');

const tmpdir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'hujja-store-'));
const FIX = (n) => path.join(__dirname, '..', 'fixtures', 'files', n);

test('a root-level export proceeds directly to opening its temporary file', async (t) => {
  const root = path.parse(path.resolve('.')).root;
  const target = path.join(root, 'defense.pdf');
  const mkdir = t.mock.method(fs.promises, 'mkdir', () => assert.fail('mkdir called on root'));
  const readOnly = Object.assign(new Error('read-only test destination'), { code: 'EROFS' });
  t.mock.method(fs.promises, 'open', async (temp, flags) => {
    assert.equal(path.dirname(temp), root);
    assert.equal(flags, 'w');
    throw readOnly;
  });
  await assert.rejects(atomicWrite(target, Buffer.alloc(0), { backup: false }), readOnly);
  assert.equal(mkdir.mock.callCount(), 0);
});

async function makeSession(store, file = 'en_pitch.pptx', persona = 'investor') {
  const job = await runJob({ filePath: FIX(file), persona, lang: 'auto', maxQuestions: 20, includeNotes: true });
  const s = sessions.createSession({ file: { name: file, ext: path.extname(file).slice(1), size: 1, path: FIX(file) }, job, persona, lang: 'auto', maxQuestions: 20, includeNotes: true });
  await store.saveSession(s);
  return s;
}

test('settings: defaults, validation and persistence', async () => {
  const dir = tmpdir();
  const st = new Store(dir);
  assert.deepEqual(st.settings, { ...DEFAULT_SETTINGS });
  await st.setSettings({ theme: 'dark', maxQuestions: 30, timerSeconds: 7, persona: 'hacker', uiLang: 'ar', keepHistory: 'yes' });
  assert.equal(st.settings.theme, 'dark');
  assert.equal(st.settings.maxQuestions, 30);
  assert.equal(st.settings.timerSeconds, 60); // invalid ignored
  assert.equal(st.settings.persona, 'academic');
  assert.equal(st.settings.keepHistory, true);
  assert.equal(new Store(dir).settings.uiLang, 'ar');
});

test('settings: a corrupt file falls back to the backup, then to defaults', async () => {
  const dir = tmpdir();
  const st = new Store(dir);
  await st.setSettings({ theme: 'light' });
  await st.setSettings({ theme: 'dark' }); // .bak now holds "light"
  fs.writeFileSync(path.join(dir, 'settings.json'), '{ broken');
  assert.equal(new Store(dir).settings.theme, 'light');
  fs.writeFileSync(path.join(dir, 'settings.json.bak'), 'garbage');
  assert.equal(new Store(dir).settings.theme, 'system');
});

test('atomic writes: 200 concurrent writes leave a valid file and no temp files', async () => {
  const dir = tmpdir();
  const f = path.join(dir, 'x.json');
  await Promise.all(Array.from({ length: 200 }, (_, i) => atomicWrite(f, JSON.stringify({ i, pad: 'x'.repeat(5000) }))));
  const obj = JSON.parse(fs.readFileSync(f, 'utf8'));
  assert.equal(typeof obj.i, 'number');
  assert.deepEqual(fs.readdirSync(dir).filter((n) => n.includes('.tmp-')), []);
});

test('sessions: save, list, get, reload, delete; index rebuilt if lost', async () => {
  const dir = tmpdir();
  const st = new Store(dir);
  const s1 = await makeSession(st);
  const s2 = await makeSession(st, 'ar_thesis.pptx', 'academic');
  assert.equal(st.list().length, 2);
  assert.equal(st.list()[0].id, s2.id); // newest first
  const st2 = new Store(dir);
  assert.equal(st2.get(s1.id).file.name, 'en_pitch.pptx');
  fs.writeFileSync(path.join(dir, 'sessions', 'index.json'), 'nope');
  fs.rmSync(path.join(dir, 'sessions', 'index.json.bak'), { force: true });
  assert.equal(new Store(dir).list().length, 2);
  await st2.deleteSession(s1.id);
  assert.equal(new Store(dir).list().length, 1);
  assert.equal(st2.get('../../etc/passwd'), null);
  assert.equal(await st2.deleteSession('../x'), false);
});

test('history off: sessions live in memory and files are removed; back on writes them again', async () => {
  const dir = tmpdir();
  const st = new Store(dir);
  const s = await makeSession(st);
  await st.setSettings({ keepHistory: false });
  assert.equal(fs.existsSync(path.join(dir, 'sessions')), false);
  assert.equal(st.get(s.id).id, s.id); // still open this run
  const s2 = await makeSession(st);
  assert.equal(fs.existsSync(path.join(dir, 'sessions')), false);
  assert.equal(st.list().length, 2);
  await st.setSettings({ keepHistory: true });
  assert.equal(new Store(dir).list().length, 2);
  assert.ok(new Store(dir).get(s2.id));
  await st.deleteAll();
  assert.equal(new Store(dir).list().length, 0);
});

test('question updates are validated; custom questions can be added and deleted', async () => {
  const st = new Store(tmpdir());
  const s = await makeSession(st);
  const q = s.questions[0];
  assert.equal(sessions.updateQuestion(s, q.id, { status: 'hacked' }).status, 'new');
  assert.equal(sessions.updateQuestion(s, q.id, { status: 'ready', notes: 'n'.repeat(30000), practiced: true }).status, 'ready');
  assert.equal(q.notes.length, 20000);
  assert.equal(q.practiced, 1);
  assert.equal(sessions.updateQuestion(s, 'nope', { status: 'ready' }), null);
  assert.equal(sessions.addQuestion(s, { question: '   ' }), null);
  const c = sessions.addQuestion(s, { question: 'Why this sample size?', category: 'Method', defense: 'Power analysis' });
  assert.equal(c.origin, 'user');
  assert.equal(s.questions[s.questions.length - 1].n, s.questions.length);
  assert.equal(sessions.deleteQuestion(s, q.id), false); // engine questions cannot be deleted
  assert.equal(sessions.deleteQuestion(s, c.id), true);
});

test('re-check keeps notes and statuses for questions that still apply and reports the change', async () => {
  const st = new Store(tmpdir());
  const s = await makeSession(st);
  const keep = s.questions.find((q) => q.type === 'missing');
  sessions.updateQuestion(s, keep.id, { status: 'needs-work', notes: 'my plan' });
  sessions.addQuestion(s, { question: 'Mine' });
  // simulate an improved deck: same sections minus the superlatives
  const improved = s.sections.map((x) => ({ ...x, body: x.body.replace(/The best/g, 'A measured') }));
  const job = await runJob({ sections: improved, docName: 'en_pitch.pptx', persona: 'investor', lang: 'auto', maxQuestions: 20, includeNotes: true });
  const { session: next, delta } = sessions.mergeRecheck(s, job);
  const kept = next.questions.find((q) => q.id === keep.id);
  assert.equal(kept.status, 'needs-work');
  assert.equal(kept.notes, 'my plan');
  assert.ok(next.questions.some((q) => q.origin === 'user' && q.question === 'Mine'));
  assert.ok(delta.resolved >= 1);
  assert.equal(next.history.length, 2);
});

test('report HTML escapes document content and respects options', async () => {
  const st = new Store(tmpdir());
  const s = await makeSession(st);
  s.file.name = '<script>alert(1)</script>.pptx';
  s.questions[0].notes = '<img src=x onerror=alert(1)>';
  s.questions[1].status = 'dismissed';
  const html = buildReportHtml(s, { version: '1.0.0' });
  assert.doesNotMatch(html, /<script>alert/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /Content-Security-Policy/);
  assert.doesNotMatch(html, new RegExp(s.questions[1].question.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(buildReportHtml(s, { includeDismissed: true }), new RegExp(s.questions[1].question.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(buildReportHtml(s, { includeNotes: false }), /onerror/);
  s.lang = 'ar';
  assert.match(buildReportHtml(s, {}), /dir="rtl"/);
});

test('runJob reuses stored sections without the file', async () => {
  const job = await runJob({ filePath: FIX('en_proposal.docx'), persona: 'grant', lang: 'en', maxQuestions: 20, includeNotes: true });
  const again = await runJob({ sections: job.sections, docName: 'p.docx', persona: 'academic', lang: 'en', maxQuestions: 10, includeNotes: true });
  assert.equal(again.report.persona, 'academic');
  assert.equal(again.report.questions.length, 10);
});

test('an export overwrite preserves an existing sibling backup', async () => {
  const file = path.join(tmpdir(), 'دليل المراجعة.pdf');
  fs.writeFileSync(file, 'old export');
  fs.writeFileSync(file + '.bak', 'user backup');
  const pdf = Buffer.from([0x25, 0x50, 0x44, 0x46, 0, 255]);
  await atomicWrite(file, pdf, { backup: false });
  assert.deepEqual(fs.readFileSync(file), pdf);
  assert.equal(fs.readFileSync(file + '.bak', 'utf8'), 'user backup');
});

test('queued deletion wins over an earlier save and clears index backups', async () => {
  const dir = tmpdir();
  const store = new Store(dir);
  const session = await makeSession(store);
  await Promise.all([store.saveSession(session), store.deleteSession(session.id)]);
  assert.deepEqual(new Store(dir).list(), []);
  assert.equal(store.get(session.id), null);
  assert.deepEqual(fs.readdirSync(store.sessionsDir), ['index.json']);
});

test('a failed review deletion is reported and can be retried', async () => {
  const store = new Store(tmpdir());
  const session = await makeSession(store);
  const backup = path.join(store.sessionsDir, session.id + '.json.bak');
  fs.mkdirSync(backup);
  await assert.rejects(store.deleteSession(session.id));
  assert.equal(store.get(session.id).id, session.id);
  fs.rmdirSync(backup);
  assert.equal(await store.deleteSession(session.id), true);
});
