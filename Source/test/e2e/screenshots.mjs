// Captures the Store screenshots from the real, running app (packaged build), at desktop resolution.
// Usage: node test/e2e/screenshots.mjs <app-binary> <demoDir> <outDir> <en|ar>
import { _electron as electron } from 'playwright';
import fs from 'fs';
import os from 'os';
import path from 'path';

const [BIN, DEMO, OUT, LANG] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const ud = fs.mkdtempSync(path.join(os.tmpdir(), `hujja-shots-${LANG}-`));
fs.writeFileSync(path.join(ud, 'settings.json'), JSON.stringify({ onboardingDone: true, uiLang: LANG, theme: 'light', persona: 'academic' }));
const D = (f) => path.resolve(DEMO, f);
const docs = LANG === 'ar'
  ? { main: D('رسالة ماجستير - إدارة الطاقة في الشبكات الصغيرة.pptx'), second: D('مقترح منحة - إدارة الطاقة لمحطات التحلية.docx'), third: D('Sunline Pitch - Seed Round.pptx') }
  : { main: D('Campus Microgrid MPC - Thesis Defense.pptx'), second: D('Sunline Pitch - Seed Round.pptx'), third: D('Fleet Electrification Pilot - Board Paper.docx') };

const app = await electron.launch({
  executablePath: BIN, args: ['--force-device-scale-factor=1'],
  env: { ...process.env, HUJJA_USER_DATA: ud, HUJJA_TEST: '1', HUJJA_TEST_PICK: docs.main, HUJJA_TEST_EXPORT_DIR: ud },
});
const win = await app.firstWindow();
await app.evaluate(({ BrowserWindow }) => { const w = BrowserWindow.getAllWindows()[0]; w.setContentSize(1440, 900); w.center(); });
await win.waitForSelector('.nav-btn');
await win.waitForTimeout(500);

let n = 0;
async function shot(name) {
  await win.evaluate(() => { document.querySelectorAll('.toast').forEach((t) => t.remove()); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  await win.waitForTimeout(450);
  const b64 = await app.evaluate(async ({ BrowserWindow }) => (await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64'));
  n++;
  const file = path.join(OUT, `${String(n).padStart(2, '0')}-${name}.png`);
  fs.writeFileSync(file, Buffer.from(b64, 'base64'));
  console.log('saved', file);
}
const api = (fn, ...args) => win.evaluate(([f, a]) => window.hujja[f](...a), [fn, args]);

// seed history with two older reviews (with some progress) so History looks real
const seed = async (file, persona, lang, readyCount, needsCount) => {
  const r = await api('analyze', { path: file, persona, lang, maxQuestions: 20, includeNotes: true });
  if (r.error) throw new Error(`${file}: ${r.error.code}`);
  const qs = r.session.questions;
  for (let i = 0; i < readyCount; i++) await api('updateQuestion', r.session.id, qs[i].id, { status: 'ready' });
  for (let i = readyCount; i < readyCount + needsCount; i++) await api('updateQuestion', r.session.id, qs[i].id, { status: 'needs-work' });
  return r.session;
};
const thirdSession = await seed(docs.third, LANG === 'ar' ? 'investor' : 'executive', LANG === 'ar' ? 'ar' : 'auto', 6, 2);
const secondSession = await seed(docs.second, LANG === 'ar' ? 'grant' : 'investor', 'auto', 3, 3);
await win.evaluate(() => location.reload());
await win.waitForSelector('.nav-btn');

/* 1 home with file + panel */
await win.click('#choose-file');
await win.waitForSelector('.file-card');
await win.click('[data-persona="academic"]');
await win.waitForTimeout(300);
await shot('home');

/* run the main review */
await win.click('#start');
await win.waitForSelector('.detail', { timeout: 60000 });
await win.waitForTimeout(900);

// map question ids → types from the stored session
const sess = await win.evaluate(async () => { const l = await window.hujja.listSessions(); return (await window.hujja.getSession(l.sessions[0].id)).session; });
const byType = (t) => sess.questions.find((q) => q.type === t);
const clickQ = async (q) => {
  await win.click(`.q-item[data-qid="${q.id}"]`);
  await win.evaluate(() => { document.querySelector('main').scrollTop = 0; });
  await win.waitForTimeout(250);
};

const answers = LANG === 'ar'
  ? {
    sup: 'سأستبدل «الأفضل» بنتيجة مقيسة: خفض الهدر من ١٨٪ إلى ٤٫٦٪ مقارنة بالمتحكم القائم على القواعد في السيناريو نفسه، مع الإشارة إلى أن المقارنة مع طرق منشورة أخرى عمل مستقبلي.',
    inc: 'الرقم الصحيح ٢١٬٤٠٠ دينار (السيناريو المحسّن). رقم ٢٣٬٩٠٠ دينار هو المتحكم القائم على القواعد، وسأوضح ذلك على الشريحة ٦.',
  }
  : {
    sup: 'I will replace “the best” with the measured result: curtailment fell from 18% to 4.6% against the rule-based controller in the same scenario. Comparing with published MPC variants is future work.',
    inc: '21,400 JOD is the MPC case; 23,900 JOD is the rule-based baseline. I will label both on slide 7 so the difference is explicit.',
  };

/* 2 strong claim with answer draft, needs work */
const sup = byType('superlative') || byType('assumption');
await clickQ(sup);
await win.fill('#answer', answers.sup);
await win.waitForSelector('.saved.on');
await win.click('[data-status="needs-work"]');
await win.waitForTimeout(400);
await shot('question-detail');

/* 3 inconsistency, ready */
const inc = byType('inconsistency');
await clickQ(inc);
await win.fill('#answer', answers.inc);
await win.waitForSelector('.saved.on');
await win.click('[data-status="ready"]');
// a little more progress so the summary looks used
for (const q of sess.questions.filter((x) => x.type === 'classic').slice(0, 2)) await api('updateQuestion', sess.id, q.id, { status: 'ready' });
await win.evaluate(() => document.querySelector('[data-view="review"]').click());
await win.waitForSelector('.detail');
await clickQ(inc);
await shot('figures-mismatch');

/* 4 coverage */
await win.click('#tab-coverage');
await shot('coverage');

/* 5 figures */
await win.click('#tab-figures');
await shot('figures');

/* 6 rehearsal with timer running */
await win.click('#tab-questions');
await win.click('#go-rehearse');
await win.waitForSelector('#reh-question');
await win.click('#timer-toggle');
await win.waitForTimeout(7400);
await win.click('#timer-toggle'); // pause so the capture is stable
await shot('rehearsal');

/* 7 rehearsal, framework revealed */
await win.click('#reveal');
await shot('rehearsal-framework');

/* 8 history */
await win.click('[data-view="history"]');
await win.waitForSelector('.list-row');
await shot('history');

/* 9 export dialog */
await win.click('[data-view="review"]');
await win.waitForSelector('#export');
await win.evaluate(() => { document.querySelector('main').scrollTop = 0; });
await win.click('#export');
await win.waitForSelector('#export-go');
await shot('export');
await win.keyboard.press('Escape');

/* 10 dark theme on the second review */
await win.click('[data-view="settings"]');
await win.selectOption('#set-theme', 'dark');
await win.waitForTimeout(400);
await win.evaluate(async (id) => { document.querySelector('[data-view="history"]').click(); }, secondSession.id);
await win.waitForSelector(`.list-row[data-session="${secondSession.id}"]`);
await win.click(`.list-row[data-session="${secondSession.id}"]`);
await win.waitForSelector('.detail');
const s2 = (await api('getSession', secondSession.id)).session;
const pick2 = s2.questions.find((q) => q.type === 'inconsistency') || s2.questions.find((q) => q.severity === 'critical');
await clickQ(pick2);
await shot('dark-theme');

await app.close();
console.log('done', n);
