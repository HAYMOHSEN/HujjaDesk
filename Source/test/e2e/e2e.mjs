// End-to-end tests on the packaged app (Linux build of the same code that ships for Windows).
// Usage: node test/e2e/e2e.mjs <path-to-app-binary>
import { _electron as electron } from 'playwright';
import fs from 'fs';
import os from 'os';
import path from 'path';

const BIN = process.argv[2] || './dist/linux-unpacked/hujjadesk';
const FIX = path.resolve('test/fixtures/files');
const results = [];
let currentErrors = [];

async function launch({ userData, pick, exportDir, timeoutMs, size } = {}) {
  const ud = userData || fs.mkdtempSync(path.join(os.tmpdir(), 'hujja-e2e-'));
  if (!userData) fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ uiLang: 'en' }));
  const env = { ...process.env, HUJJA_USER_DATA: ud, HUJJA_TEST: '1' };
  if (pick) env.HUJJA_TEST_PICK = pick;
  if (exportDir) env.HUJJA_TEST_EXPORT_DIR = exportDir;
  if (timeoutMs) env.HUJJA_TEST_TIMEOUT_MS = String(timeoutMs);
  const app = await electron.launch({ executablePath: BIN, args: [], env });
  const win = await app.firstWindow();
  currentErrors = [];
  win.on('console', (m) => { if (m.type() === 'error') currentErrors.push(m.text()); });
  win.on('pageerror', (e) => currentErrors.push(`pageerror: ${e.message}`));
  if (size) await app.evaluate(({ BrowserWindow }, s) => BrowserWindow.getAllWindows()[0].setSize(s[0], s[1]), size);
  await win.waitForSelector('.nav-btn', { timeout: 20000 });
  return { app, win, ud };
}

async function step(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    if (currentErrors.length) throw new Error(`console errors: ${currentErrors.join(' | ')}`);
    results.push({ name, ok: true, ms: Date.now() - t0 });
    console.log(`PASS ${name} (${Date.now() - t0} ms)`);
  } catch (e) {
    results.push({ name, ok: false, ms: Date.now() - t0, error: String(e.message || e).slice(0, 400) });
    console.log(`FAIL ${name}: ${String(e.message || e).slice(0, 400)}`);
  }
  currentErrors = [];
}
const assert = (c, msg) => { if (!c) throw new Error(msg || 'assertion failed'); };
const skipOnboarding = async (win) => { const b = await win.$('#ob-skip'); if (b) await b.click(); };

async function analyze(win, persona = 'investor') {
  await skipOnboarding(win);
  await win.click('#choose-file');
  await win.waitForSelector('.file-card');
  await win.click(`[data-persona="${persona}"]`);
  await win.click('#start');
  await win.waitForSelector('.detail', { timeout: 60000 });
}

/* ---------------------------------------------------------------- 1 */
let shared;
await step('first run shows onboarding; finishing it is remembered', async () => {
  const L = await launch();
  await L.win.waitForSelector('#ob-next');
  for (let i = 0; i < 3; i++) await L.win.click('#ob-next');
  await L.win.waitForTimeout(300);
  assert(!(await L.win.$('#ob-next')), 'onboarding closed');
  await L.app.close();
  const L2 = await launch({ userData: L.ud });
  await L2.win.waitForTimeout(600);
  assert(!(await L2.win.$('#ob-next')), 'no onboarding on second run');
  await L2.app.close();
});

await step('renderer is sandboxed and offline: no Node, network blocked, popups denied', async () => {
  const L = await launch();
  await skipOnboarding(L.win);
  const r = await L.win.evaluate(async () => {
    const out = { require: typeof require, process: typeof process, api: typeof window.hujja };
    try { await fetch('https://example.com/'); out.fetch = 'allowed'; } catch { out.fetch = 'blocked'; }
    out.open = window.open('https://example.com') === null ? 'denied' : 'opened';
    return out;
  });
  currentErrors = currentErrors.filter((e) => !/Content Security Policy|example\.com|ERR_BLOCKED|Failed to fetch/i.test(e));
  assert(r.require === 'undefined' && r.process === 'undefined', `node exposed: ${JSON.stringify(r)}`);
  assert(r.api === 'object', 'bridge present');
  assert(r.fetch === 'blocked', 'fetch must be blocked');
  assert(r.open === 'denied', 'window.open must be denied');
  const wins = await L.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length);
  assert(wins === 1, `windows: ${wins}`);
  await L.app.close();
});

await step('“Try a sample” loads the bundled sample deck and reviews it', async () => {
  const L = await launch();
  await skipOnboarding(L.win);
  await L.win.click('#try-sample');
  await L.win.waitForSelector('.file-card');
  assert((await L.win.textContent('.file-name')).startsWith('Sample - '), 'sample name');
  await L.win.click('#start');
  await L.win.waitForSelector('.detail', { timeout: 30000 });
  assert((await L.win.$$eval('.q-item', (x) => x.length)) >= 10, 'sample questions');
  await L.app.close();
});

await step('home: start is disabled until a file is chosen; choosing a file shows it', async () => {
  const L = await launch({ pick: path.join(FIX, 'en_pitch.pptx') });
  await skipOnboarding(L.win);
  assert(await L.win.$eval('#start', (b) => b.disabled), 'start disabled');
  await L.win.click('#choose-file');
  await L.win.waitForSelector('.file-card');
  assert((await L.win.textContent('.file-name')) === 'en_pitch.pptx', 'file name shown');
  assert(!(await L.win.$eval('#start', (b) => b.disabled)), 'start enabled');
  await L.app.close();
});

const exportDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hujja-exp-'));
await step('full review of an English pitch as investors', async () => {
  shared = await launch({ pick: path.join(FIX, 'en_pitch.pptx'), exportDir });
  const t0 = Date.now();
  await analyze(shared.win, 'investor');
  const ms = Date.now() - t0;
  const n = await shared.win.$$eval('.q-item', (x) => x.length);
  const tabN = await shared.win.textContent('#tab-questions .n');
  assert(n >= 10 && String(n) === tabN.trim(), `questions ${n} vs tab ${tabN}`);
  const first = await shared.win.textContent('.q-item .t');
  assert(/incumbent|team|raising/i.test(first), `first question should be a missing pillar: ${first}`);
  assert(ms < 20000, `analysis took ${ms} ms`);
});

await step('selecting questions, writing an answer (autosaved), setting status and progress', async () => {
  const { win } = shared;
  const items = await win.$$('.q-item');
  await items[3].click();
  const qid = await items[3].getAttribute('data-qid');
  assert((await win.getAttribute('.detail', 'data-qid')) === qid, 'detail follows selection');
  await win.fill('#answer', 'Our moat is the insurer integration; two signed letters prove it.');
  await win.waitForSelector('.saved.on', { timeout: 5000 });
  await win.click('[data-status="ready"]');
  await win.waitForTimeout(300);
  const prog = await win.textContent('#progress-text');
  assert(/^1 of \d+ ready$/.test(prog.trim()), `progress: ${prog}`);
  assert(await win.$(`.q-item[data-qid="${qid}"] .st-ico.ready`), 'list shows ready');
});

await step('keyboard navigation in the question list', async () => {
  const { win } = shared;
  await win.click('.q-item');
  await win.keyboard.press('ArrowDown');
  await win.keyboard.press('ArrowDown');
  const sel = await win.$eval('.q-item[aria-selected="true"] .num', (e) => e.textContent);
  assert(sel === '3', `selected #${sel}`);
});

await step('dismiss and restore a question; filters and search', async () => {
  const { win } = shared;
  const before = await win.$$eval('.q-item', (x) => x.length);
  await win.click('.q-item >> nth=1');
  await win.click('#dismiss-q');
  await win.waitForTimeout(200);
  assert((await win.$$eval('.q-item', (x) => x.length)) === before - 1, 'dismissed leaves the list');
  await win.click('[data-filter="dismissed"]');
  assert((await win.$$eval('.q-item', (x) => x.length)) === 1, 'dismissed filter');
  await win.click('.q-item');
  await win.click('#dismiss-q'); // restore
  await win.click('[data-filter="all"]');
  assert((await win.$$eval('.q-item', (x) => x.length)) === before, 'restored');
  await win.fill('#q-search', 'TAM');
  const n = await win.$$eval('.q-item', (x) => x.length);
  assert(n >= 1 && n < before, `search results ${n}`);
  await win.fill('#q-search', 'zzzz-no-match');
  assert(await win.$('.q-list .empty'), 'empty state for no match');
  await win.fill('#q-search', '');
});

await step('add and delete your own question', async () => {
  const { win } = shared;
  const before = await win.$$eval('.q-item', (x) => x.length);
  await win.click('#add-question');
  await win.fill('#add-q', 'Why did you pick installers as the first channel?');
  await win.fill('#add-cat', 'Go-to-market');
  await win.click('#add-save');
  await win.waitForTimeout(300);
  assert((await win.$$eval('.q-item', (x) => x.length)) === before + 1, 'added');
  assert((await win.textContent('#q-text')).startsWith('Why did you pick installers'), 'selected new question');
  await win.click('.detail-actions .danger');
  await win.click('.dialog .btn.danger');
  await win.waitForTimeout(300);
  assert((await win.$$eval('.q-item', (x) => x.length)) === before, 'deleted');
});

await step('coverage, figures and document tabs', async () => {
  const { win } = shared;
  await win.click('#tab-coverage');
  const missing = await win.$$eval('.cov-ico.no', (x) => x.length);
  assert(missing >= 2, `missing pillars ${missing}`);
  await win.click('.cov-item .btn');
  await win.waitForSelector('.detail');
  assert((await win.getAttribute('#tab-questions', 'aria-selected')) === 'true', 'jumped to question');
  await win.click('#tab-figures');
  assert(await win.$('.banner.warn'), 'inconsistency banner ($4.2B vs $5B)');
  const rows = await win.$$eval('table.data tbody tr', (x) => x.length);
  assert(rows >= 6, `figure rows ${rows}`);
  await win.click('#tab-document');
  const secs = await win.$$eval('.doc-sec', (x) => x.length);
  assert(secs === 9, `sections ${secs}`);
  assert((await win.$$eval('.doc-sec', (x) => x.map((e) => e.textContent).join(' '))).includes('Hidden slide'), 'hidden slide marked');
  await win.click('#tab-questions');
});

await step('rehearsal: timer runs, pauses and resets; framework reveal; marking advances', async () => {
  const { win } = shared;
  await win.click('#go-rehearse');
  await win.waitForSelector('#reh-question');
  const q1 = await win.textContent('#reh-question');
  await win.click('#timer-toggle');
  await win.waitForTimeout(2300);
  const v = await win.textContent('.timer .val b');
  assert(v === '00:58' || v === '00:57', `timer ${v}`);
  await win.click('#timer-toggle'); // pause
  await win.waitForTimeout(1200);
  assert((await win.textContent('.timer .val b')) === v, 'paused');
  await win.click('#timer-reset');
  assert((await win.textContent('.timer .val b')) === '01:00', 'reset');
  await win.click('#reveal');
  assert(await win.$('#reh-fw'), 'framework visible');
  await win.keyboard.press('r');
  assert(!(await win.$('#reh-fw')), 'framework hidden with R');
  await win.keyboard.press('2');
  await win.waitForTimeout(300);
  const q2 = await win.textContent('#reh-question');
  assert(q1 !== q2, 'moved to next');
  assert((await win.textContent('#reh-pos')).startsWith('Question 2 of'), 'position');
});

await step('rehearsal: short timer reaches time-up and counts over time', async () => {
  const { win } = shared;
  await win.selectOption('#reh-time', '30');
  await win.waitForTimeout(200);
  await win.evaluate(() => document.getElementById('timer-toggle').click());
  // jump the clock: patch Date.now inside the page to simulate 31 s
  await win.evaluate(() => { const real = Date.now; const offset = 31000; Date.now = () => real() + offset; });
  await win.waitForTimeout(700);
  const msg = await win.textContent('#timeup');
  assert(/Time/.test(msg), `time-up message: ${msg}`);
  assert((await win.textContent('.timer .val b')).startsWith('+'), 'over time shown');
  await win.evaluate(() => { location.reload(); });
});

await step('rehearsal round ends with a summary', async () => {
  const { win } = shared;
  await win.waitForSelector('.nav-btn');
  // after reload the app opens home; reopen the review from Recent
  await win.click('.list-row');
  await win.waitForSelector('.detail');
  await win.click('#go-rehearse');
  await win.selectOption('#reh-filter', 'top');
  await win.waitForSelector('#reh-question');
  const total = Number((await win.textContent('#reh-pos')).match(/of (\d+)/)[1]);
  for (let i = 0; i < total; i++) { await win.click('#mark-needs'); await win.waitForTimeout(120); }
  await win.waitForSelector('#reh-done');
  assert((await win.textContent('#reh-done')).includes(`${total} need work`), 'summary counts');
  await win.click('#reh-done .btn.primary');
  await win.waitForSelector('#reh-question');
});

await step('export: PDF and HTML defense kits are written and valid', async () => {
  const { win } = shared;
  await win.click('[data-view="review"]');
  await win.waitForSelector('#export');
  await win.click('#export');
  await win.click('#export-go');
  await win.waitForSelector('.toast', { timeout: 30000 });
  await win.click('#export');
  await win.click('[data-format="html"]');
  await win.click('#export-go');
  await win.waitForTimeout(1500);
  const files = fs.readdirSync(exportDir);
  const pdf = files.find((f) => f.endsWith('.pdf'));
  const html = files.find((f) => f.endsWith('.html'));
  assert(pdf && html, `exports: ${files.join(', ')}`);
  const pbuf = fs.readFileSync(path.join(exportDir, pdf));
  assert(pbuf.subarray(0, 5).toString() === '%PDF-' && pbuf.length > 20000, `pdf size ${pbuf.length}`);
  const h = fs.readFileSync(path.join(exportDir, html), 'utf8');
  assert(h.includes('Defense kit') && h.includes('insurer integration'), 'html contains answer notes');
  assert(!/<script/i.test(h), 'no scripts in export');
});

await step('switch panel creates a second review; history lists both', async () => {
  const { win } = shared;
  await win.click('#switch-panel');
  await win.click('.dialog [data-persona="grant"]');
  await win.click('#switch-go');
  await win.waitForFunction(() => document.querySelector('.rev-meta')?.textContent.includes('Grant'), null, { timeout: 30000 });
  await win.waitForSelector('.detail');
  await win.click('[data-view="history"]');
  const rows = await win.$$eval('.list-row', (x) => x.length);
  assert(rows === 2, `history rows ${rows}`);
  await win.fill('#hist-search', 'nomatch');
  assert(await win.$('.empty'), 'history search empty state');
  await win.fill('#hist-search', '');
});

await step('notes and statuses survive a restart', async () => {
  const ud = shared.ud;
  await shared.app.close();
  shared = await launch({ userData: ud, exportDir });
  await shared.win.click('[data-view="history"]');
  await shared.win.click('.list-row >> nth=1'); // the investor review (older)
  await shared.win.waitForSelector('.detail');
  // the rehearsal round marked the critical/high questions "needs work"; those statuses must survive
  const ok = await shared.win.evaluate(() => document.querySelectorAll('.st-ico.needs-work, .st-ico.ready').length);
  assert(ok >= 3, `statuses persisted: ${ok}`);
  await shared.win.click('[data-filter="open"]');
  await shared.win.click('[data-filter="all"]');
  const found = await shared.win.evaluate(async () => {
    const items = [...document.querySelectorAll('.q-item')];
    for (const it of items) { it.click(); await new Promise((r) => setTimeout(r, 30)); if (document.getElementById('answer').value.includes('insurer')) return true; }
    return false;
  });
  assert(found, 'answer notes persisted');
});

await step('delete a review from history', async () => {
  const { win } = shared;
  await win.click('[data-view="history"]');
  await win.click('.list-row .btn.danger');
  await win.click('.dialog .btn.danger');
  await win.waitForTimeout(300);
  assert((await win.$$eval('.list-row', (x) => x.length)) === 1, 'one left');
  await shared.app.close();
});

/* ------------------------------------------------------------ re-check */
await step('re-check an updated file keeps notes and reports changes; a moved file can be located', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hujja-rc-'));
  const target = path.join(dir, 'deck.pptx');
  fs.copyFileSync(path.join(FIX, 'en_pitch.pptx'), target);
  const L = await launch({ pick: target });
  await analyze(L.win, 'investor');
  await L.win.fill('#answer', 'kept note');
  await L.win.waitForSelector('.saved.on');
  fs.copyFileSync(path.join(FIX, 'big_deck.pptx'), target); // "updated" deck
  await L.win.click('#recheck');
  await L.win.waitForSelector('.toast', { timeout: 60000 });
  const toastText = await L.win.textContent('.toast');
  assert(/Re-checked: \d+ resolved, \d+ new/.test(toastText), toastText);
  fs.rmSync(target);
  await L.win.click('#recheck');
  await L.win.waitForSelector('.dialog');
  assert((await L.win.textContent('.dialog')).includes('can’t be found'), 'not found message');
  assert((await L.win.textContent('.dialog')).includes('Locate the file'), 'locate action');
  await L.win.keyboard.press('Escape');
  await L.app.close();
});

/* -------------------------------------------------------------- errors */
for (const [file, phrase] of [
  ['encrypted.pdf', 'password-protected'], ['protected.docx', 'password-protected'], ['legacy.ppt', 'older file format'],
  ['scanned.pdf', 'No readable text'], ['bomb.docx', 'too large'], ['truncated.pptx', 'damaged'], ['wrongtype.pptx', 'extension doesn’t match'],
  ['empty.pptx', 'empty'], ['binary.txt', 'can’t read this type'],
]) {
  await step(`clear error for ${file}`, async () => {
    const L = await launch({ pick: path.join(FIX, file) });
    await skipOnboarding(L.win);
    await L.win.click('#choose-file');
    if (await L.win.$('.file-card')) {
      await L.win.click('#start');
    }
    await L.win.waitForSelector('.dialog .icon-wrap.err', { timeout: 30000 });
    const text = await L.win.textContent('.dialog');
    assert(text.includes(phrase), `message: ${text}`);
    await L.win.click('.dialog .btn.primary');
    assert(await L.win.$('#dropzone'), 'back on home');
    await L.app.close();
  });
}

await step('analysis timeout stops the reader and explains it', async () => {
  const L = await launch({ pick: path.join(FIX, 'big_deck.pptx'), timeoutMs: 5 });
  await skipOnboarding(L.win);
  await L.win.click('#choose-file');
  await L.win.click('#start');
  await L.win.waitForSelector('.dialog .icon-wrap.err', { timeout: 20000 });
  assert((await L.win.textContent('.dialog')).includes('took too long'), 'timeout message');
  await L.app.close();
});

await step('cancel during analysis returns to home without an error', async () => {
  const L = await launch({ pick: path.join(FIX, 'big_deck.pptx') });
  await skipOnboarding(L.win);
  await L.win.click('#choose-file');
  await L.win.click('#start');
  await L.win.waitForSelector('#cancel-analysis');
  await L.win.click('#cancel-analysis');
  await L.win.waitForTimeout(800);
  assert(!(await L.win.$('.dialog')), 'no dialog after cancel');
  assert(await L.win.$('#dropzone'), 'home');
  await L.app.close();
});

for (const [file, persona, expect] of [['en_report.pdf', 'executive', '3 pages'], ['ar_logical.pdf', 'grant', '1 pages'], ['client.odp', 'client', '2 slides'], ['en_proposal.docx', 'grant', 'sections']]) {
  await step(`reviews ${file} as ${persona}`, async () => {
    const L = await launch({ pick: path.join(FIX, file) });
    await analyze(L.win, persona);
    assert((await L.win.textContent('.rev-meta')).includes(expect), `meta: ${await L.win.textContent('.rev-meta')}`);
    assert((await L.win.$$eval('.q-item', (x) => x.length)) >= 5, 'questions listed');
    await L.app.close();
  });
}

await step('large deck (400 slides, notes) is reviewed within 20 s', async () => {
  const L = await launch({ pick: path.join(FIX, 'big_deck.pptx') });
  const t0 = Date.now();
  await analyze(L.win, 'executive');
  const ms = Date.now() - t0;
  assert(ms < 20000, `took ${ms} ms`);
  assert((await L.win.textContent('.rev-meta')).includes('400 slides'), 'slide count');
  await L.app.close();
});

await step('a synthetic drop without a real file path is refused politely', async () => {
  const L = await launch();
  await skipOnboarding(L.win);
  await L.win.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(['x'], 'fake.pptx'));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  });
  await L.win.waitForSelector('.dialog .icon-wrap.err');
  await L.win.click('.dialog .btn.primary');
  await L.app.close();
});

/* ---------------------------------------------------- Arabic, settings */
await step('Arabic interface, RTL layout and an Arabic thesis reviewed in Arabic', async () => {
  const L = await launch({ pick: path.join(FIX, 'ar_thesis.pptx') });
  await skipOnboarding(L.win);
  await L.win.click('[data-view="settings"]');
  await L.win.selectOption('#set-lang', 'ar');
  await L.win.waitForTimeout(300);
  assert((await L.win.getAttribute('html', 'dir')) === 'rtl', 'rtl');
  assert((await L.win.textContent('[data-view="settings"]')).includes('الإعدادات'), 'arabic nav');
  await L.win.click('[data-view="home"]');
  await analyze(L.win, 'academic');
  const q = await L.win.textContent('#q-text');
  assert(/[؀-ۿ]/.test(q), `arabic question: ${q}`);
  const overflow = await L.win.evaluate(() => document.querySelector('main').scrollWidth - document.querySelector('main').clientWidth);
  assert(overflow <= 1, `horizontal overflow ${overflow}`);
  await L.app.close();
});

await step('theme, history off and delete-all in settings', async () => {
  const L = await launch({ pick: path.join(FIX, 'utf8.txt') });
  await analyze(L.win, 'executive');
  await L.win.click('[data-view="settings"]');
  await L.win.selectOption('#set-theme', 'dark');
  await L.win.waitForTimeout(200);
  assert((await L.win.getAttribute('html', 'data-theme')) === 'dark', 'dark');
  await L.win.click('#set-history');
  await L.win.waitForTimeout(400);
  assert(!fs.existsSync(path.join(L.ud, 'sessions')), 'session files removed when history is off');
  await L.win.click('[data-view="history"]');
  assert(await L.win.$('.banner.info'), 'history-off banner');
  assert((await L.win.$$eval('.list-row', (x) => x.length)) === 1, 'still listed for this run');
  await L.win.click('[data-view="settings"]');
  await L.win.click('#delete-all');
  await L.win.click('.dialog .btn.danger');
  await L.win.waitForTimeout(300);
  await L.win.click('[data-view="history"]');
  assert(await L.win.$('.empty'), 'history empty');
  await L.app.close();
  const L2 = await launch({ userData: L.ud });
  assert((await L2.win.getAttribute('html', 'data-theme')) === 'dark', 'theme persisted');
  await L2.app.close();
});

await step('keyboard shortcuts: Ctrl+, settings, F1 help, Ctrl+N home; Esc closes dialogs', async () => {
  const L = await launch();
  await skipOnboarding(L.win);
  await L.win.keyboard.press('Control+Comma');
  assert(await L.win.$('#set-theme'), 'settings');
  await L.win.keyboard.press('F1');
  assert((await L.win.textContent('h1')).includes('How HujjaDesk works'), 'help');
  await L.win.keyboard.press('Control+n');
  assert(await L.win.$('#dropzone'), 'home');
  await L.win.click('[data-view="settings"]');
  await L.win.click('#delete-all');
  await L.win.keyboard.press('Escape');
  assert(!(await L.win.$('.dialog')), 'esc closes');
  await L.app.close();
});

await step('small window (900×620): no horizontal overflow on main screens', async () => {
  const L = await launch({ pick: path.join(FIX, 'en_proposal.docx'), size: [900, 620] });
  await analyze(L.win, 'grant');
  for (const v of ['review', 'rehearse', 'history', 'settings', 'help', 'home']) {
    await L.win.click(`[data-view="${v}"]`);
    await L.win.waitForTimeout(150);
    const o = await L.win.evaluate(() => document.querySelector('main').scrollWidth - document.querySelector('main').clientWidth);
    assert(o <= 1, `${v} overflows by ${o}px`);
  }
  await L.app.close();
});

/* ------------------------------------------------------------- report */
const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} end-to-end checks passed`);
fs.writeFileSync('test/e2e/last-run.json', JSON.stringify({ at: new Date().toISOString(), binary: BIN, results }, null, 2));
process.exit(passed === results.length ? 0 : 1);
