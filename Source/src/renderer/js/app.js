// HujjaDesk renderer entry: shell, navigation, home view and the analysis flow.
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { t, setLang, getLang, fmtDate, fmtSize } from './i18n.js';
import { S, api, persona, on, emit } from './state.js';
import { toast, modal, errorDialog, isDialogOpen } from './ui.js';
import { personaName } from './labels.js';
import { renderReview, focusSearch } from './views/review.js';
import { renderRehearse, rehearseKey, stopRehearsal } from './views/rehearse.js';
import { renderHistory } from './views/history.js';
import { renderSettings } from './views/settings.js';
import { renderHelp } from './views/help.js';

const root = document.getElementById('app');
let sidebar; let mainEl;

/* ------------------------------------------------------------- appearance */
const darkMq = window.matchMedia('(prefers-color-scheme: dark)');
export function applyTheme() {
  const pref = S.settings.theme;
  const dark = pref === 'dark' || (pref === 'system' && darkMq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
darkMq.addEventListener('change', () => applyTheme());

export function applyLang() {
  const lang = S.settings.uiLang || (S.boot.systemLang.startsWith('ar') ? 'ar' : 'en');
  setLang(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

/* ------------------------------------------------------------- navigation */
export function go(view, opts = {}) {
  if (S.view === 'rehearse' && view !== 'rehearse') stopRehearsal();
  S.view = view;
  renderSidebar();
  renderMain(opts);
  mainEl.scrollTop = 0;
}

export function rerender() {
  renderSidebar();
  renderMain({ keepScroll: true });
}

function navButton(view, iconName, label, { sub, disabled } = {}) {
  const b = h('button', { class: 'nav-btn', 'data-view': view, onclick: () => go(view), title: label },
    icon(iconName, 20), h('span', { class: 'label' }, label, sub ? h('span', { class: 'sub' }, sub) : null));
  if (S.view === view) b.setAttribute('aria-current', 'page');
  if (disabled) b.disabled = true;
  return b;
}

function renderSidebar() {
  clear(sidebar);
  sidebar.append(
    h('div', { class: 'brand' }, h('img', { src: 'img/icon-256.png', alt: '' }),
      h('div', null, h('div', { class: 'brand-name' }, t('app.name')), h('div', { class: 'brand-tag' }, t('app.tag')))),
    navButton('home', 'newdoc', t('nav.new')),
    navButton('review', 'review', t('nav.review'), { sub: S.current ? S.current.file.name : null, disabled: !S.current }),
    navButton('rehearse', 'timer', t('nav.rehearse'), { disabled: !S.current }),
    navButton('history', 'history', t('nav.history')),
    h('div', { class: 'nav-spacer' }),
    navButton('settings', 'settings', t('nav.settings')),
    navButton('help', 'help', t('nav.help')),
    h('div', { class: 'nav-sep' }),
    h('div', { class: 'offline-pill', title: t('about.offline') }, icon('shield', 16), h('span', null, t('nav.offline'))),
  );
}

function renderMain(opts = {}) {
  const keep = opts.keepScroll ? mainEl.scrollTop : 0;
  clear(mainEl);
  document.title = S.current && (S.view === 'review' || S.view === 'rehearse') ? `${S.current.file.name} — ${t('app.name')}` : t('app.name');
  switch (S.view) {
    case 'review': if (S.current) { renderReview(mainEl, opts); break; } S.view = 'home'; // falls through
    case 'home': renderHome(mainEl); break;
    case 'rehearse': renderRehearse(mainEl, opts); break;
    case 'history': renderHistory(mainEl); break;
    case 'settings': renderSettings(mainEl); break;
    case 'help': renderHelp(mainEl); break;
    default: renderHome(mainEl);
  }
  if (opts.keepScroll) mainEl.scrollTop = keep;
}

/* ------------------------------------------------------------------- home */
function fileExt(name) { return (name.split('.').pop() || '').toLowerCase(); }

function renderHome(el) {
  const P = S.pending;
  const page = h('div', { class: 'page' });
  page.append(h('div', { class: 'page-head' }, h('div', null, h('h1', null, t('home.title')), h('p', { class: 'lead' }, t('home.lead')))));

  /* drop zone */
  const drop = h('div', { class: 'drop', id: 'dropzone' });
  if (P.file) {
    const ext = fileExt(P.file.name);
    drop.append(
      h('div', { class: 'file-card' },
        h('div', { class: `file-badge ${ext}` }, ext.toUpperCase()),
        h('div', { class: 'grow' }, h('div', { class: 'file-name selectable', title: P.file.name }, P.file.name),
          h('div', { class: 'faint' }, `${fmtSize(P.file.size)} · ${t('drop.ready')}`)),
        h('button', { class: 'btn sm ghost', onclick: () => pickFile() }, t('drop.change'))),
      h('div', { class: 'privacy' }, icon('lock', 16), t('drop.privacy')),
    );
  } else {
    drop.append(
      h('div', { class: 'art' }, icon('upload', 34)),
      h('h2', null, t('drop.title')),
      h('div', { class: 'faint' }, t('drop.or')),
      h('button', { class: 'btn primary', id: 'choose-file', onclick: () => pickFile() }, icon('file', 18), t('drop.choose')),
      h('div', { class: 'formats' }, t('drop.formats')),
      h('div', { class: 'privacy' }, icon('lock', 16), t('drop.privacy')),
      h('button', { class: 'btn sm ghost', id: 'try-sample', onclick: () => useSample() }, icon('sparkle', 16), t('drop.sample')),
    );
  }

  /* options */
  const qlang = h('select', { id: 'opt-qlang', onchange: (e) => { P.lang = e.target.value; } },
    ...['auto', 'en', 'ar'].map((v) => h('option', { value: v, selected: P.lang === v }, t(`opt.${v}`))));
  const count = h('select', { id: 'opt-count', onchange: (e) => { P.count = Number(e.target.value); } },
    ...[10, 20, 30, 50].map((v) => h('option', { value: String(v), selected: P.count === v }, String(v))));
  const notes = h('input', { type: 'checkbox', id: 'opt-notes', checked: P.notes, onchange: (e) => { P.notes = e.target.checked; } });
  const options = h('div', { class: 'options' },
    h('div', { class: 'field' }, h('label', { for: 'opt-qlang' }, t('opt.qlang')), qlang),
    h('div', { class: 'field' }, h('label', { for: 'opt-count' }, t('opt.count')), count),
    h('div', { class: 'field' }, h('span', { class: 'field-label' }, ' '), h('label', { class: 'switch', title: t('opt.notes.help') }, notes, t('opt.notes'))),
  );

  const startBtn = h('button', { class: 'btn primary lg', id: 'start', disabled: !P.file, onclick: () => startReview() }, icon('target', 20), t('home.start'));
  const startBar = h('div', { class: 'start-bar' }, startBtn, P.file ? null : h('span', { class: 'faint' }, t('home.needFile')));

  /* panel picker */
  const list = h('div', { class: 'panel-list', role: 'radiogroup', 'aria-label': t('home.panel') });
  for (const p of S.personas) {
    const checked = P.persona === p.id;
    const card = h('button', {
      class: 'panel-card', role: 'radio', 'aria-checked': checked ? 'true' : 'false', 'data-persona': p.id, tabindex: checked ? '0' : '-1',
      onclick: () => { P.persona = p.id; renderMain({ keepScroll: true }); document.querySelector(`[data-persona="${p.id}"]`)?.focus(); },
      onkeydown: (e) => {
        const ids = S.personas.map((x) => x.id);
        const i = ids.indexOf(p.id);
        let j = -1;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % ids.length;
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + ids.length) % ids.length;
        if (j >= 0) { e.preventDefault(); P.persona = ids[j]; renderMain({ keepScroll: true }); document.querySelector(`[data-persona="${ids[j]}"]`)?.focus(); }
      },
    },
    h('span', { class: 'ico' }, icon(p.icon, 22)),
    h('span', null, h('div', { class: 'name' }, personaName(p)), h('div', { class: 'blurb' }, p.blurb[getLang()])),
    h('span', { class: 'tick' }, checked ? icon('check', 13) : null));
    list.append(card);
  }

  page.append(h('div', { class: 'home-grid' },
    h('div', null, drop, h('div', { class: 'card pad', style: { 'margin-top': '16px' } }, options, startBar)),
    h('div', null, h('div', { class: 'section-title' }, t('home.panel')), list)));

  /* recent */
  if (S.sessions.length) {
    const rec = h('div', { class: 'recent' }, h('div', { class: 'section-title' }, t('home.recent'),
      h('button', { class: 'btn sm ghost more', onclick: () => go('history') }, t('home.all'))));
    const card = h('div', { class: 'card list-card' });
    for (const s of S.sessions.slice(0, 4)) card.append(sessionRow(s));
    rec.append(card);
    page.append(rec);
  }
  el.append(page);
}

export function sessionRow(s, extra) {
  const ext = (s.ext || '').toLowerCase();
  const p = persona(s.persona);
  return h('div', { class: 'list-row', role: 'button', tabindex: '0', 'data-session': s.id,
    onclick: () => openSession(s.id), onkeydown: (e) => { if (e.key === 'Enter') openSession(s.id); } },
  h('div', { class: `file-badge ${ext}`, style: { width: '38px', height: '44px', 'font-size': '10px' } }, ext.toUpperCase()),
  h('div', { style: { 'min-width': '0' } }, h('div', { class: 'file-name', title: s.name }, s.name),
    h('div', { class: 'faint', style: { 'font-size': '12.5px' } }, `${personaName(p)} · ${fmtDate(s.updatedAt)}`)),
  h('div', { class: 'chip' }, t('hist.ready', { ready: s.ready, total: s.total })),
  extra || h('div', { class: 'mini-score' }, s.score === null ? '—' : String(s.score), h('small', null, t('rev.readiness'))));
}

/* ------------------------------------------------------------ file + flow */
export async function pickFile() {
  const r = await api.pickFile();
  if (!r || r.canceled) return;
  if (r.error) { await errorDialog(r.error.code, { ext: r.error.ext || '' }); return; }
  S.pending.file = r.file;
  if (S.view !== 'home') go('home'); else renderMain({ keepScroll: true });
  document.getElementById('start')?.focus();
}

async function useSample() {
  const r = await api.sampleFile(getLang());
  if (r.error) { await errorDialog(r.error.code); return; }
  S.pending.file = r.file;
  S.pending.persona = 'academic';
  renderMain({ keepScroll: true });
  document.getElementById('start')?.focus();
}

async function acceptDropped(file) {
  const r = await api.inspectDropped(file);
  if (r.error) { await errorDialog(r.error.code, { ext: r.error.ext || '' }); return; }
  S.pending.file = r.file;
  go('home');
  document.getElementById('start')?.focus();
}

/** Shows the progress dialog while a job runs. Returns the job result. */
export async function withProgress(panelId, job) {
  let closeFn = null;
  const steps = {
    read: h('div', { class: 'step', 'data-step': 'read' }, h('span', { class: 's-ico' }), t('prog.read')),
    extract: h('div', { class: 'step', 'data-step': 'extract' }, h('span', { class: 's-ico' }), t('prog.extract')),
    review: h('div', { class: 'step', 'data-step': 'review' }, h('span', { class: 's-ico' }), t('prog.review', { panel: personaName(persona(panelId)) })),
  };
  const setStage = (stage) => {
    const order = ['read', 'extract', 'review'];
    const idx = stage === 'review' ? 2 : 0;
    order.forEach((k, i) => {
      steps[k].classList.toggle('done', i < idx);
      steps[k].classList.toggle('active', i === idx || (stage === 'read' && i === 1));
      const ico = steps[k].querySelector('.s-ico');
      clear(ico);
      if (i < idx) ico.append(icon('check', 13));
    });
  };
  setStage('read');
  const off = api.onProgress(setStage);
  modal((close) => {
    closeFn = close;
    return {
      title: t('prog.title'), icon: 'sparkle', dismissable: false,
      body: [h('div', { class: 'steps', 'aria-live': 'polite' }, steps.read, steps.extract, steps.review), h('div', { class: 'faint' }, t('prog.note'))],
      actions: [{ label: t('prog.cancel'), id: 'cancel-analysis', onClick: () => api.cancel() }],
    };
  });
  S.busy = true;
  try {
    return await job();
  } finally {
    S.busy = false;
    off();
    if (closeFn) closeFn();
  }
}

async function startReview() {
  const P = S.pending;
  if (!P.file || S.busy) return;
  const r = await withProgress(P.persona, () => api.analyze({ path: P.file.path, persona: P.persona, lang: P.lang, maxQuestions: P.count, includeNotes: P.notes }));
  if (r.error) {
    if (r.error.code !== 'cancelled') await errorDialog(r.error.code, { ext: r.error.ext || '' });
    return;
  }
  await showSession(r.session);
}

export async function showSession(session, opts = {}) {
  S.current = session;
  S.review = { tab: 'questions', filter: 'all', search: '', selected: session.questions[0] ? session.questions[0].id : null };
  S.rehearse.order = [];
  const l = await api.listSessions();
  S.sessions = l.sessions || S.sessions;
  go(opts.view || 'review');
}

export async function openSession(id) {
  const r = await api.getSession(id);
  if (r.error) { await errorDialog(r.error.code); return; }
  await showSession(r.session);
}

export async function refreshSessions() {
  const l = await api.listSessions();
  S.sessions = l.sessions || [];
}

/* -------------------------------------------------------------- onboarding */
async function onboarding() {
  const slides = [
    { t: 'ob.1.t', d: 'ob.1.d', art: h('img', { src: 'img/icon-256.png', alt: '' }) },
    { t: 'ob.2.t', d: 'ob.2.d', art: h('div', { class: 'big' }, icon('shield', 72)) },
    { t: 'ob.3.t', d: 'ob.3.d', art: h('div', { class: 'big' }, icon('timer', 72)) },
  ];
  let i = 0;
  await modal((close) => {
    const art = h('div', { class: 'ob-art' });
    const title = h('h2', { id: 'ob-title' });
    const body = h('p', { class: 'muted' });
    const dots = h('div', { class: 'ob-dots', 'aria-hidden': 'true' });
    const next = h('button', { class: 'btn primary', id: 'ob-next' });
    const skip = h('button', { class: 'btn ghost', id: 'ob-skip', onclick: () => close(true) }, t('ob.skip'));
    const paint = () => {
      clear(art).append(slides[i].art);
      title.textContent = t(slides[i].t);
      body.textContent = t(slides[i].d);
      clear(dots).append(...slides.map((_, k) => h('i', { class: k === i ? 'on' : '' })));
      next.textContent = i === slides.length - 1 ? t('ob.start') : t('ob.next');
      skip.style.visibility = i === slides.length - 1 ? 'hidden' : 'visible';
    };
    next.addEventListener('click', () => { if (i < slides.length - 1) { i++; paint(); next.focus(); } else close(true); });
    paint();
    return {
      cls: 'ob', dismissable: true,
      raw: [art, h('div', { class: 'dialog-head' }, title), h('div', { class: 'dialog-body' }, body),
        h('div', { class: 'dialog-foot' }, h('div', { class: 'grow row' }, dots), skip, next)],
    };
  });
  const r = await api.setSettings({ onboardingDone: true });
  if (r && r.settings) S.settings = r.settings;
}

/* ------------------------------------------------------------- shortcuts */
function onKey(e) {
  if (isDialogOpen()) return;
  const ctrl = e.ctrlKey || e.metaKey;
  if (S.view === 'rehearse' && !ctrl && rehearseKey(e)) return;
  if (ctrl && e.key.toLowerCase() === 'o') { e.preventDefault(); pickFile(); }
  else if (ctrl && e.key.toLowerCase() === 'n') { e.preventDefault(); go('home'); }
  else if (ctrl && e.key.toLowerCase() === 'e' && S.current) { e.preventDefault(); emit('export', 'pdf'); }
  else if (ctrl && e.key.toLowerCase() === 'f' && S.view === 'review') { e.preventDefault(); focusSearch(); }
  else if (ctrl && e.key.toLowerCase() === 'r') { e.preventDefault(); if (S.current) go('rehearse'); }
  else if (ctrl && e.key === ',') { e.preventDefault(); go('settings'); }
  else if (e.key === 'F1') { e.preventDefault(); go('help'); }
}

/* ------------------------------------------------------------------ boot */
async function boot() {
  const init = await api.init();
  S.boot = init;
  S.settings = init.settings;
  S.personas = init.personas;
  S.sessions = init.sessions || [];
  const st = S.settings;
  Object.assign(S.pending, { persona: st.persona, lang: st.questionLang, count: st.maxQuestions, notes: st.includeNotes });
  applyTheme();
  applyLang();

  sidebar = h('nav', { class: 'sidebar', 'aria-label': 'HujjaDesk' });
  mainEl = h('main', { id: 'main', tabindex: '-1' });
  root.append(sidebar, mainEl);
  go('home');

  document.addEventListener('keydown', onKey);
  // drag & drop anywhere in the window
  let depth = 0;
  const setOver = (v) => document.getElementById('dropzone')?.classList.toggle('over', v);
  window.addEventListener('dragenter', (e) => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { depth++; setOver(true); e.preventDefault(); } });
  window.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) setOver(false); });
  window.addEventListener('dragover', (e) => { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = S.busy ? 'none' : 'copy'; });
  window.addEventListener('drop', (e) => {
    e.preventDefault(); depth = 0; setOver(false);
    if (S.busy || isDialogOpen()) return;
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) acceptDropped(f);
  });

  on('settings', (next) => {
    const langChanged = next.uiLang !== S.settings.uiLang;
    S.settings = next;
    applyTheme();
    if (langChanged) { applyLang(); rerender(); }
  });

  on('sessions-changed', () => { refreshSessions(); });

  if (!S.settings.onboardingDone) onboarding();
}

window.addEventListener('error', (e) => console.error('ui error', e.message));
window.addEventListener('unhandledrejection', (e) => console.error('ui rejection', e.reason));
boot().catch((e) => {
  console.error(e);
  root.textContent = 'HujjaDesk could not start. Please restart the app.';
});

export { toast, renderMain };
