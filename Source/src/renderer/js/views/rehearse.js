// Rehearsal mode: one question at a time against the clock, with self-assessment.
import { h, clear } from '../dom.js';
import { icon } from '../icons.js';
import { t, getLang } from '../i18n.js';
import { S, api, sevOf, emit } from '../state.js';
import { timerRing, toast } from '../ui.js';
import { refText } from '../labels.js';
import { go } from '../app.js';

let tick = null;
let timer = { state: 'idle', total: 60, startedAt: 0, elapsedBefore: 0 };
let ring = null;
let hostEl = null;
let audio = null;
let announced = false;

function buildOrder(startAt) {
  const s = S.current;
  let qs = s.questions.filter((q) => q.status !== 'dismissed');
  if (S.rehearse.filter === 'open') qs = qs.filter((q) => q.status !== 'ready');
  if (S.rehearse.filter === 'top') qs = qs.filter((q) => q.origin !== 'user' && (q.severity === 'critical' || q.severity === 'high'));
  let ids = qs.map((q) => q.id);
  if (S.rehearse.shuffle) {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  }
  if (startAt && ids.includes(startAt)) ids = [startAt, ...ids.filter((x) => x !== startAt)];
  S.rehearse.order = ids;
  S.rehearse.index = 0;
  S.rehearse.revealed = false;
  S.rehearse.results = {};
  S.rehearse.sessionId = s.id;
  S.rehearse.done = false;
}

function elapsed() {
  return timer.elapsedBefore + (timer.state === 'running' ? (Date.now() - timer.startedAt) / 1000 : 0);
}

function resetTimer() {
  clearInterval(tick); tick = null;
  timer = { state: 'idle', total: S.settings.timerSeconds || 60, startedAt: 0, elapsedBefore: 0 };
  announced = false;
  paintTimer();
}

function startPause() {
  if (timer.state === 'running') {
    timer.elapsedBefore = elapsed();
    timer.state = 'paused';
    clearInterval(tick); tick = null;
  } else {
    timer.state = 'running';
    timer.startedAt = Date.now();
    clearInterval(tick);
    tick = setInterval(paintTimer, 250);
  }
  paintTimer();
}

function beep() {
  if (!S.settings.timeUpSound) return;
  try {
    audio = audio || new AudioContext();
    const now = audio.currentTime;
    for (const at of [0, 0.32]) {
      const o = audio.createOscillator(); const g = audio.createGain();
      o.type = 'sine'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, now + at);
      g.gain.exponentialRampToValueAtTime(0.25, now + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.25);
      o.connect(g).connect(audio.destination);
      o.start(now + at); o.stop(now + at + 0.27);
    }
  } catch { /* audio unavailable */ }
}

function paintTimer() {
  if (!ring) return;
  const remaining = Math.round(timer.total - elapsed());
  ring.set(remaining, timer.total);
  if (remaining <= 0 && timer.state === 'running' && !announced) {
    announced = true;
    beep();
    const msg = document.getElementById('timeup');
    if (msg) msg.textContent = t('reh.timeUp');
  }
  const b = document.getElementById('timer-toggle');
  if (b) {
    clear(b).append(icon(timer.state === 'running' ? 'pause' : 'play', 18),
      timer.state === 'running' ? t('reh.pause') : timer.state === 'paused' ? t('reh.resume') : t('reh.start'));
  }
}

export function stopRehearsal() {
  clearInterval(tick); tick = null;
  if (timer.state === 'running') { timer.elapsedBefore = elapsed(); timer.state = 'paused'; }
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch { /* ignore */ }
}

function voiceFor(lang) {
  try {
    const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    return voices.find((v) => v.lang && v.lang.toLowerCase().startsWith(lang)) || null;
  } catch {
    return null;
  }
}

function speak(text, lang) {
  const v = voiceFor(lang);
  if (!v) return;
  const synth = window.speechSynthesis;
  if (synth.speaking) { synth.cancel(); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v; u.lang = v.lang; u.rate = 0.95;
  synth.speak(u);
}

function currentQ() {
  const id = S.rehearse.order[S.rehearse.index];
  return S.current.questions.find((q) => q.id === id) || null;
}

function move(delta) {
  const n = S.rehearse.order.length;
  const next = S.rehearse.index + delta;
  if (next < 0) return;
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch { /* ignore */ }
  if (next >= n) { S.rehearse.done = true; resetTimer(); paint(); return; }
  S.rehearse.index = next;
  S.rehearse.revealed = false;
  resetTimer();
  paint();
}

async function mark(status) {
  const q = currentQ();
  if (!q) return;
  const r = await api.updateQuestion(S.current.id, q.id, { status, practiced: true });
  if (r && r.question) Object.assign(q, r.question);
  S.rehearse.results[q.id] = status;
  emit('sessions-changed');
  move(1);
}

export function rehearseKey(e) {
  if (!S.current || S.view !== 'rehearse' || S.rehearse.done) return false;
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return false;
  const rtl = getLang() === 'ar';
  if (e.key === ' ' || e.code === 'Space') {
    if (tag === 'BUTTON') return false;
    e.preventDefault(); startPause(); return true;
  }
  if (e.key === 'r' || e.key === 'R') { e.preventDefault(); S.rehearse.revealed = !S.rehearse.revealed; paint(); return true; }
  if (e.key === '1') { e.preventDefault(); mark('needs-work'); return true; }
  if (e.key === '2') { e.preventDefault(); mark('ready'); return true; }
  if (e.key === 'ArrowRight') { e.preventDefault(); move(rtl ? -1 : 1); return true; }
  if (e.key === 'ArrowLeft') { e.preventDefault(); move(rtl ? 1 : -1); return true; }
  return false;
}

export function renderRehearse(el, opts = {}) {
  hostEl = el;
  if (!S.current) {
    el.append(h('div', { class: 'page' }, h('div', { class: 'card empty' }, h('div', { class: 'art' }, icon('timer', 30)),
      h('h3', null, t('reh.title')), h('div', null, t('reh.noSession')), h('button', { class: 'btn primary', onclick: () => go('home') }, t('nav.new')))));
    return;
  }
  if (opts.startAt || S.rehearse.sessionId !== S.current.id || !S.rehearse.order.length) buildOrder(opts.startAt);
  resetTimer();
  paint();
}

function paint() {
  const el = hostEl;
  if (!el) return;
  clear(el);
  const s = S.current;
  const page = h('div', { class: 'page' });
  const reh = h('div', { class: 'reh' });
  const lang = s.lang === 'ar' ? 'ar' : 'en';

  /* bar */
  const filterSel = h('select', { id: 'reh-filter', 'aria-label': t('reh.filter'), onchange: (e) => { S.rehearse.filter = e.target.value; buildOrder(); resetTimer(); paint(); } },
    ...['all', 'open', 'top'].map((v) => h('option', { value: v, selected: S.rehearse.filter === v }, t(`reh.f.${v}`))));
  const timeSel = h('select', { id: 'reh-time', 'aria-label': t('reh.time'), onchange: async (e) => {
    const v = Number(e.target.value);
    const r = await api.setSettings({ timerSeconds: v });
    if (r && r.settings) S.settings = r.settings;
    resetTimer();
  } }, ...[30, 60, 90, 120, 180].map((v) => h('option', { value: String(v), selected: (S.settings.timerSeconds || 60) === v }, `${v}s`)));
  const shuffle = h('label', { class: 'switch' }, h('input', { type: 'checkbox', id: 'reh-shuffle', checked: S.rehearse.shuffle, onchange: (e) => { S.rehearse.shuffle = e.target.checked; buildOrder(); resetTimer(); paint(); } }), t('reh.shuffle'));
  reh.append(h('div', { class: 'page-head', style: { 'margin-bottom': '0' } }, h('div', null, h('h1', null, t('reh.title')), h('p', { class: 'lead' }, s.file.name))));
  reh.append(h('div', { class: 'reh-bar' }, filterSel, h('span', { class: 'faint' }, t('reh.time')), timeSel, shuffle, h('span', { class: 'grow' }),
    h('button', { class: 'btn ghost', onclick: () => go('review') }, icon(getLang() === 'ar' ? 'right' : 'left', 18), t('reh.back'))));

  const order = S.rehearse.order;
  if (!order.length) {
    reh.append(h('div', { class: 'card empty' }, h('div', { class: 'art' }, icon('search', 28)), h('div', null, t('reh.empty'))));
    page.append(reh); el.append(page); return;
  }

  if (S.rehearse.done) {
    const vals = Object.values(S.rehearse.results);
    const ready = vals.filter((v) => v === 'ready').length;
    const needs = vals.filter((v) => v === 'needs-work').length;
    reh.append(h('div', { class: 'card empty', id: 'reh-done' }, h('div', { class: 'art' }, icon('check', 30)),
      h('h3', null, t('reh.done.title')), h('div', null, t('reh.done.body', { n: vals.length, ready, needs })),
      h('div', { class: 'row wrap', style: { 'justify-content': 'center' } },
        needs ? h('button', { class: 'btn primary', onclick: () => { S.rehearse.filter = 'open'; buildOrder(); resetTimer(); paint(); } }, t('reh.again')) : null,
        h('button', { class: 'btn', onclick: () => go('review') }, t('reh.back')))));
    page.append(reh); el.append(page); return;
  }

  const q = currentQ();
  if (!q) { buildOrder(); paint(); return; }
  const sev = sevOf(q);
  ring = timerRing();

  const card = h('div', { class: 'card reh-card' });
  card.append(h('div', { class: 'row wrap' }, h('span', { class: `sev ${sev}` }, t(`sev.${sev}`)),
    h('b', null, q.origin === 'user' ? (q.category || t('sev.custom')) : q.category),
    h('span', { class: 'grow' }), h('span', { class: 'chip', id: 'reh-pos' }, t('reh.of', { i: S.rehearse.index + 1, n: order.length }))));

  const left = h('div', { style: { display: 'grid', gap: '14px', 'min-width': '0' } },
    h('div', { class: 'reh-q selectable', id: 'reh-question', lang }, q.question),
    q.refs && q.refs.length ? h('div', { class: 'refs' }, h('span', { class: 'ref-pill' }, h('span', null, `${refText(q.refs[0])}${q.refs[0].title ? ` · ${q.refs[0].title}` : ''}`))) : null,
    h('div', { id: 'timeup', class: 'timeup', 'aria-live': 'assertive' }));
  card.append(h('div', { class: 'reh-main' }, left, ring.el));

  const hasVoice = !!voiceFor(lang);
  card.append(h('div', { class: 'reh-controls' },
    h('button', { class: 'btn primary', id: 'timer-toggle', onclick: startPause }),
    h('button', { class: 'btn', id: 'timer-reset', onclick: resetTimer }, icon('reset', 18), t('reh.reset')),
    hasVoice ? h('button', { class: 'btn', id: 'read-aloud', onclick: () => speak(q.question, lang) }, icon('volume', 18), t('reh.read')) : null,
    h('button', { class: 'btn', id: 'reveal', 'aria-expanded': S.rehearse.revealed ? 'true' : 'false', onclick: () => { S.rehearse.revealed = !S.rehearse.revealed; paint(); } },
      icon(S.rehearse.revealed ? 'eyeoff' : 'eye', 18), S.rehearse.revealed ? t('reh.hide') : t('reh.reveal'))));

  if (S.rehearse.revealed) {
    if (q.defense) card.append(h('div', { class: 'box fw', id: 'reh-fw' }, h('div', { class: 'h' }, icon('shield', 15), t('q.fw')), h('div', { class: 'fw-text', lang }, q.defense)));
    if (q.notes && q.notes.trim()) card.append(h('div', { class: 'box why' }, h('div', { class: 'h' }, icon('note', 15), t('reh.yourNotes')), h('div', { class: 'excerpt' }, q.notes)));
  }

  const rtl = getLang() === 'ar';
  card.append(h('div', { class: 'reh-foot' },
    h('button', { class: 'btn ghost', id: 'reh-prev', disabled: S.rehearse.index === 0, onclick: () => move(-1) }, icon(rtl ? 'right' : 'left', 18), t('reh.prev')),
    h('span', { class: 'grow keys' }, t('reh.keys')),
    h('button', { class: 'btn', id: 'mark-needs', onclick: () => mark('needs-work') }, icon('flag', 18), t('reh.needs'), h('span', { class: 'kbd' }, '1')),
    h('button', { class: 'btn primary', id: 'mark-ready', onclick: () => mark('ready') }, icon('check', 18), t('reh.ready'), h('span', { class: 'kbd', style: { color: 'inherit', 'border-color': 'currentColor' } }, '2')),
    h('button', { class: 'btn ghost', id: 'reh-next', onclick: () => move(1) }, t('reh.next'), icon(rtl ? 'left' : 'right', 18))));

  reh.append(card);
  page.append(reh);
  el.append(page);
  paintTimer();
}

// voices load asynchronously in Chromium
if (window.speechSynthesis) {
  window.speechSynthesis.addEventListener?.('voiceschanged', () => { if (S.view === 'rehearse' && hostEl && !S.rehearse.done) paint(); });
}

export { toast };
