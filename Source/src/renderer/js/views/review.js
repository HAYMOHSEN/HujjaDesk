// Review view: summary, questions (list + detail), coverage, figures and document tabs.
import { h, clear, excerptNode, debounce } from '../dom.js';
import { icon } from '../icons.js';
import { t, getLang } from '../i18n.js';
import { S, api, persona, on, activeQuestions, sevOf } from '../state.js';
import { toast, modal, errorDialog, confirmDialog, gauge } from '../ui.js';
import { refText, sectionsLabel, personaName } from '../labels.js';
import { go, withProgress, showSession, refreshSessions } from '../app.js';

let hosts = {};

const FILTERS = ['all', 'open', 'critical', 'high', 'medium', 'standard', 'custom', 'dismissed'];

function filtered() {
  const s = S.current;
  const f = S.review.filter;
  const q = S.review.search.trim().toLowerCase();
  return s.questions.filter((x) => {
    if (f === 'dismissed') { if (x.status !== 'dismissed') return false; } else if (x.status === 'dismissed') return false;
    if (f === 'open' && x.status === 'ready') return false;
    if (['critical', 'high', 'medium', 'standard'].includes(f) && (x.origin === 'user' || x.severity !== f)) return false;
    if (f === 'custom' && x.origin !== 'user') return false;
    if (q) {
      const hay = `${x.question} ${x.category || ''} ${x.term || ''} ${x.defense || ''} ${x.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function countFor(f) {
  const s = S.current;
  return s.questions.filter((x) => {
    if (f === 'dismissed') return x.status === 'dismissed';
    if (x.status === 'dismissed') return false;
    if (f === 'all') return true;
    if (f === 'open') return x.status !== 'ready';
    if (f === 'custom') return x.origin === 'user';
    return x.origin !== 'user' && x.severity === f;
  }).length;
}

export function renderReview(el) {
  const s = S.current;
  hosts = {};
  const page = h('div', { class: 'page', style: { 'max-width': '1360px' } });
  const p = persona(s.persona);

  /* header */
  const ext = (s.file.ext || '').toUpperCase();
  const head = h('div', { class: 'rev-head' },
    h('div', { class: 'rev-title' },
      h('h1', { class: 'selectable', title: s.file.name }, s.file.name),
      h('div', { class: 'rev-meta' },
        h('span', { class: 'chip' }, icon('file', 14), ext),
        h('span', { class: 'chip' }, sectionsLabel(s)),
        h('span', { class: 'chip', title: t('rev.panel') }, icon(p.icon, 14), personaName(p)),
        h('span', { class: 'chip' }, icon('globe', 14), t('rev.lang', { lang: t(`opt.${s.lang}`) })))),
    h('div', { class: 'row wrap' },
      h('button', { class: 'btn', id: 'switch-panel', onclick: switchPanel }, icon('client', 18), t('rev.switch')),
      s.file.path ? h('button', { class: 'btn', id: 'recheck', title: t('rev.recheck.tip'), onclick: recheck }, icon('refresh', 18), t('rev.recheck')) : null,
      h('button', { class: 'btn', id: 'export', onclick: () => exportDialog() }, icon('download', 18), t('rev.export')),
      h('button', { class: 'btn primary', id: 'go-rehearse', onclick: () => go('rehearse') }, icon('timer', 18), t('rev.rehearse'))));
  page.append(head);
  if (s.truncated) page.append(h('div', { class: 'banner info' }, icon('info', 20), h('div', null, t('rev.truncated'))));

  hosts.summary = h('div', { class: 'summary' });
  page.append(hosts.summary);
  renderSummary();

  /* tabs */
  const tabs = h('div', { class: 'tabs', role: 'tablist' });
  const tabDefs = [
    ['questions', t('tab.questions'), activeQuestions().length],
    ['coverage', t('tab.coverage'), `${s.report.coverage.filter((c) => c.covered).length}/${s.report.coverage.length}`],
    ['figures', t('tab.figures'), s.report.figures.length],
    ['document', t('tab.document'), s.report.document.sections],
  ];
  for (const [id, label, n] of tabDefs) {
    tabs.append(h('button', { class: 'tab', role: 'tab', id: `tab-${id}`, 'aria-selected': S.review.tab === id ? 'true' : 'false',
      onclick: () => { S.review.tab = id; renderReview(clear(el)); } }, label, h('span', { class: 'n' }, String(n))));
  }
  page.append(tabs);
  const body = h('div', { role: 'tabpanel', 'aria-labelledby': `tab-${S.review.tab}` });
  page.append(body);
  if (S.review.tab === 'questions') renderQuestions(body);
  else if (S.review.tab === 'coverage') renderCoverage(body, el);
  else if (S.review.tab === 'figures') renderFigures(body);
  else renderDocument(body);
  el.append(page);
}

function renderSummary() {
  const s = S.current;
  const host = hosts.summary;
  if (!host) return;
  clear(host);
  const r = s.report;
  const bdText = { missing: (b) => t('bd.missing', { n: b.count, of: b.of }), high: (b) => t('bd.high', { n: b.count }), medium: (b) => t('bd.medium', { n: b.count }) };
  host.append(h('div', { class: 'card gauge-card' }, gauge(r.readiness.score),
    h('div', { class: 'breakdown' },
      h('div', { class: 'lbl' }, t('rev.readiness'), h('span', { title: t('rev.readiness.help'), class: 'faint', style: { display: 'inline-flex' } }, icon('info', 15))),
      ...r.readiness.breakdown.map((b) => h('div', { class: 'row' }, h('span', { class: 'grow' }, bdText[b.key](b)), h('span', { class: 'faint' }, t('bd.pts', { p: b.points })))),
      h('div', { class: 'faint', style: { 'font-size': '12px', 'max-width': '320px' } }, t('rev.readiness.help')))));

  const act = activeQuestions();
  const by = (sev) => act.filter((q) => sevOf(q) === sev).length;
  host.append(h('div', { class: 'card stat-card' },
    h('div', { class: 'lbl', style: { 'font-weight': '700' } }, t('rev.questions')),
    h('div', { class: 'counts' },
      ...['critical', 'high', 'medium', 'standard'].map((k) => h('div', { class: `count-pill ${k}` }, h('b', null, String(by(k) + (k === 'standard' ? by('custom') : 0))), h('span', null, t(`sev.${k}`)))))));

  const ready = act.filter((q) => q.status === 'ready').length;
  const needs = act.filter((q) => q.status === 'needs-work').length;
  const total = act.length || 1;
  host.append(h('div', { class: 'card stat-card' },
    h('div', { class: 'row' }, h('b', { class: 'grow' }, t('nav.rehearse')), h('span', { class: 'muted', id: 'progress-text' }, t('rev.progress', { ready, total: act.length }))),
    h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(act.length), 'aria-valuenow': String(ready) },
      h('div', { class: 'p-ready', style: { width: `${(ready / total) * 100}%` } }), h('div', { class: 'p-needs', style: { width: `${(needs / total) * 100}%` } })),
    h('div', { class: 'legend' },
      h('span', null, h('i', { style: { background: 'var(--ok)' } }), `${t('rev.legend.ready')} ${ready}`),
      h('span', null, h('i', { style: { background: 'var(--high)' } }), `${t('rev.legend.needs')} ${needs}`),
      h('span', null, h('i', { style: { background: 'var(--surface-3)', border: '1px solid var(--border-2)' } }), `${t('rev.legend.new')} ${act.length - ready - needs}`))));
}

/* ------------------------------------------------------------- questions */
function renderQuestions(body) {
  const search = h('input', { type: 'search', id: 'q-search', placeholder: t('q.search'), 'aria-label': t('q.search'), value: S.review.search,
    oninput: (e) => { S.review.search = e.target.value; renderList(); } });
  const addBtn = h('button', { class: 'btn icon', id: 'add-question', title: t('q.add'), 'aria-label': t('q.add'), onclick: addQuestionDialog }, icon('plus', 18));
  hosts.filters = h('div', { class: 'filters', role: 'toolbar' });
  hosts.list = h('div', { class: 'q-list', role: 'listbox', 'aria-label': t('tab.questions'), tabindex: '0', onkeydown: listKeys });
  hosts.detail = h('div', { class: 'card detail-card' });
  body.append(h('div', { class: 'qa' },
    h('div', { class: 'q-side' }, h('div', { class: 'q-tools' }, search, addBtn), hosts.filters, hosts.list),
    hosts.detail));
  renderFilters();
  renderList();
  renderDetail();
}

export function focusSearch() {
  if (S.review.tab !== 'questions') { S.review.tab = 'questions'; go('review'); }
  document.getElementById('q-search')?.focus();
}

function renderFilters() {
  clear(hosts.filters);
  for (const f of FILTERS) {
    const n = countFor(f);
    if (n === 0 && !['all', 'open'].includes(f) && S.review.filter !== f) continue;
    hosts.filters.append(h('button', { class: 'filter', 'aria-pressed': S.review.filter === f ? 'true' : 'false', 'data-filter': f,
      onclick: () => { S.review.filter = f; renderFilters(); renderList(); } },
    ['critical', 'high', 'medium', 'standard', 'custom'].includes(f) ? h('span', { class: `dot ${f}` }) : null, t(`f.${f}`), h('span', { class: 'faint' }, String(n))));
  }
}

function statusIcon(q) {
  const m = { ready: 'check', 'needs-work': 'flag', dismissed: 'eyeoff' };
  return h('span', { class: `st-ico ${q.status}`, title: t(`st.${q.status}`) }, m[q.status] ? icon(m[q.status], 12) : null);
}

function renderList() {
  const list = hosts.list;
  if (!list) return;
  clear(list);
  const items = filtered();
  if (!items.length) {
    list.append(h('div', { class: 'empty' }, h('div', { class: 'art' }, icon('search', 28)), h('div', null, t('q.none'))));
    return;
  }
  if (!items.some((q) => q.id === S.review.selected)) S.review.selected = items[0].id;
  for (const q of items) {
    const sev = sevOf(q);
    const ref = q.refs && q.refs[0] ? refText(q.refs[0]) : t('q.whole');
    list.append(h('button', { class: `q-item ${q.status === 'dismissed' ? 'dismissed' : ''}`, role: 'option', 'data-qid': q.id,
      'aria-selected': q.id === S.review.selected ? 'true' : 'false', tabindex: '-1',
      onclick: () => select(q.id) },
    h('span', { class: 'num' }, String(q.n)),
    h('span', { style: { 'min-width': '0' } }, h('span', { class: 't' }, q.question),
      h('span', { class: 'm' }, h('span', { class: `dot ${sev}` }), h('span', null, q.origin === 'user' ? t('sev.custom') : q.category), h('span', null, '·'), h('span', null, ref))),
    statusIcon(q)));
  }
}

function select(id, { focusList = false } = {}) {
  S.review.selected = id;
  for (const b of hosts.list.querySelectorAll('.q-item')) b.setAttribute('aria-selected', b.dataset.qid === id ? 'true' : 'false');
  const sel = hosts.list.querySelector(`[data-qid="${CSS.escape(id)}"]`);
  if (sel) {
    // keep the item visible inside the list without moving the page
    const list = hosts.list;
    const top = sel.offsetTop - list.offsetTop;
    if (top < list.scrollTop) list.scrollTop = top - 4;
    else if (top + sel.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + sel.offsetHeight - list.clientHeight + 4;
    if (focusList) sel.focus({ preventScroll: true });
  }
  renderDetail();
}

function listKeys(e) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const items = filtered();
  if (!items.length) return;
  e.preventDefault();
  let i = items.findIndex((q) => q.id === S.review.selected);
  if (e.key === 'ArrowDown') i = Math.min(items.length - 1, i + 1);
  else if (e.key === 'ArrowUp') i = Math.max(0, i - 1);
  else if (e.key === 'Home') i = 0;
  else i = items.length - 1;
  select(items[i].id, { focusList: true });
}

async function patchQuestion(q, patch) {
  const r = await api.updateQuestion(S.current.id, q.id, patch);
  if (r.error) { toast(t('err.internal'), { kind: 'err' }); return null; }
  Object.assign(q, r.question);
  return r;
}

function renderDetail() {
  const host = hosts.detail;
  if (!host) return;
  clear(host);
  const s = S.current;
  const q = s.questions.find((x) => x.id === S.review.selected);
  if (!q) { host.append(h('div', { class: 'empty' }, h('div', { class: 'art' }, icon('review', 28)), h('div', null, t('q.none')))); return; }
  const sev = sevOf(q);
  const d = h('div', { class: 'detail', 'data-qid': q.id });

  d.append(h('div', { class: 'top' },
    h('span', { class: `sev ${sev}` }, t(`sev.${sev}`)),
    h('span', { style: { 'font-weight': '700' } }, q.origin === 'user' ? (q.category || t('sev.custom')) : q.category),
    q.practiced ? h('span', { class: 'chip' }, icon('timer', 13), t('q.practiced', { n: q.practiced })) : null,
    h('span', { class: 'faint', style: { 'margin-inline-start': 'auto' } }, `#${q.n}`)));
  d.append(h('div', { class: 'q-text', id: 'q-text' }, q.question));

  if (q.refs && q.refs.length) {
    const first = q.refs[0];
    const refs = h('div', { class: 'refs' }, h('span', { class: 'ref-pill', title: first.title || '' }, icon(first.kind === 'slide' ? 'board' : 'doc', 14),
      h('span', null, `${refText(first)}${first.title ? ` · ${first.title}` : ''}`)));
    if (q.refs.length > 1) refs.append(h('span', null, `${t('q.also')}: ${q.refs.slice(1).map(refText).join(getLang() === 'ar' ? '، ' : ', ')}`));
    d.append(refs);
  }
  if (q.excerpt || q.why) {
    d.append(h('div', { class: 'box why' }, h('div', { class: 'h' }, icon('target', 15), t('q.why')),
      q.excerpt ? excerptNode(q.excerpt) : h('div', { class: 'excerpt' }, q.why)));
  }
  if (q.defense) d.append(h('div', { class: 'box fw' }, h('div', { class: 'h' }, icon('shield', 15), t('q.fw')), h('div', { class: 'fw-text' }, q.defense)));

  /* answer notes */
  const saved = h('span', { class: 'saved', 'aria-live': 'polite' }, icon('check', 13), t('q.saved'));
  const save = debounce(async (val) => {
    const r = await patchQuestion(q, { notes: val });
    if (r) { saved.classList.add('on'); setTimeout(() => saved.classList.remove('on'), 1400); }
  }, 600);
  const ta = h('textarea', { id: 'answer', placeholder: t('q.answer.ph'), maxlength: '20000', 'aria-label': t('q.answer'),
    oninput: (e) => { q.notes = e.target.value; save(e.target.value); }, onblur: (e) => save.flush(e.target.value) });
  ta.value = q.notes || '';
  d.append(h('div', { class: 'field' }, h('div', { class: 'answer-head' }, h('label', { for: 'answer', class: 'field-label' }, t('q.answer')), saved), ta));

  /* status + actions */
  const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Status' });
  for (const st of ['new', 'needs-work', 'ready']) {
    seg.append(h('button', { class: `s-${st}`, 'aria-pressed': q.status === st ? 'true' : 'false', 'data-status': st,
      onclick: async () => { save.flush(ta.value); await patchQuestion(q, { status: st }); afterStatusChange(q); } },
    st === 'ready' ? icon('check', 14) : st === 'needs-work' ? icon('flag', 14) : null, t(`st.${st}`)));
  }
  const actions = h('div', { class: 'detail-actions' }, q.status === 'dismissed' ? h('span', { class: 'faint' }, t('q.dismissedNote')) : seg,
    h('span', { class: 'grow' }),
    h('button', { class: 'btn sm ghost', id: 'copy-q', onclick: async () => {
      try { await navigator.clipboard.writeText(q.question); toast(t('q.copied')); } catch { toast(t('err.internal'), { kind: 'err' }); }
    } }, icon('copy', 16), t('q.copy')),
    q.status !== 'dismissed' ? h('button', { class: 'btn sm ghost', onclick: () => { go('rehearse', { startAt: q.id }); } }, icon('timer', 16), t('q.rehearseThis')) : null,
    q.origin === 'user'
      ? h('button', { class: 'btn sm ghost danger', onclick: () => deleteQuestion(q) }, icon('trash', 16), t('q.delete'))
      : h('button', { class: 'btn sm ghost', id: 'dismiss-q', onclick: async () => { await patchQuestion(q, { status: q.status === 'dismissed' ? 'new' : 'dismissed' }); afterStatusChange(q); } },
        icon(q.status === 'dismissed' ? 'eye' : 'eyeoff', 16), q.status === 'dismissed' ? t('q.restore') : t('q.dismiss')));
  d.append(actions);
  host.append(d);
}

function afterStatusChange() {
  renderSummary();
  renderFilters();
  renderList();
  renderDetail();
  const tab = document.querySelector('#tab-questions .n');
  if (tab) tab.textContent = String(activeQuestions().length);
  refreshSessions();
}

async function deleteQuestion(q) {
  const ok = await confirmDialog({ title: t('q.delete'), body: t('del.q'), okLabel: t('c.delete'), danger: true });
  if (!ok) return;
  const r = await api.deleteQuestion(S.current.id, q.id);
  if (r.error) { await errorDialog(r.error.code); return; }
  S.current = r.session;
  S.review.selected = null;
  afterStatusChange();
}

async function addQuestionDialog() {
  const qIn = h('textarea', { id: 'add-q', placeholder: t('add.q.ph'), maxlength: '1000', style: { 'min-height': '80px' }, autofocus: true });
  const catIn = h('input', { type: 'text', id: 'add-cat', placeholder: t('add.cat.ph'), maxlength: '120' });
  const fwIn = h('textarea', { id: 'add-fw', maxlength: '4000', style: { 'min-height': '80px' } });
  const res = await modal((close) => ({
    title: t('add.title'), icon: 'plus', wide: true,
    body: [h('div', { class: 'field' }, h('label', { for: 'add-q' }, t('add.q')), qIn),
      h('div', { class: 'field' }, h('label', { for: 'add-cat' }, t('add.cat')), catIn),
      h('div', { class: 'field' }, h('label', { for: 'add-fw' }, t('add.fw')), fwIn)],
    actions: [{ label: t('c.cancel'), value: null },
      { label: t('add.save'), kind: 'primary', id: 'add-save', onClick: () => { if (qIn.value.trim()) close({ question: qIn.value, category: catIn.value, defense: fwIn.value }); else qIn.focus(); } }],
  }));
  if (!res) return;
  const r = await api.addQuestion(S.current.id, res);
  if (r.error) { await errorDialog(r.error.code); return; }
  S.current = r.session;
  S.review.selected = r.question.id;
  if (S.review.filter !== 'all' && S.review.filter !== 'custom' && S.review.filter !== 'open') S.review.filter = 'all';
  afterStatusChange();
}

/* ------------------------------------------------------------- coverage */
function renderCoverage(body, root) {
  const s = S.current;
  body.append(h('p', { class: 'muted', style: { 'margin-bottom': '14px' } }, t('cov.intro', { panel: personaName(persona(s.persona)) })));
  const list = h('div', { class: 'cov-list' });
  for (const c of s.report.coverage) {
    const item = h('div', { class: 'card cov-item' },
      h('div', { class: `cov-ico ${c.covered ? 'ok' : 'no'}` }, icon(c.covered ? 'check' : 'x', 18)),
      h('div', { style: { 'min-width': '0' } }, h('div', { style: { 'font-weight': '700' } }, c.name[getLang()] || c.name.en),
        c.covered
          ? h('div', { class: 'cov-where' }, ...c.where.slice(0, 3).map((w) => h('div', null, h('span', { class: 'ref-pill' }, h('span', null, refText(w.ref))), excerptNode(w.excerpt))))
          : h('div', { class: 'faint' }, t('cov.missing'))),
      c.covered ? h('span', { class: 'chip' }, t('cov.found')) : h('button', { class: 'btn sm', onclick: () => {
        const q = s.questions.find((x) => x.type === 'missing' && x.pillar === c.id);
        S.review.tab = 'questions'; S.review.filter = 'all'; S.review.search = '';
        if (q) S.review.selected = q.id;
        renderReview(clear(root));
      } }, t('cov.goto')));
    list.append(item);
  }
  body.append(list);
}

/* -------------------------------------------------------------- figures */
function renderFigures(body) {
  const s = S.current;
  const r = s.report;
  body.append(h('p', { class: 'muted', style: { 'margin-bottom': '14px' } }, t('fig.intro')));
  if (r.inconsistencies) body.append(h('div', { class: 'banner warn' }, icon('warning', 20), h('div', null, t('fig.incons', { n: r.inconsistencies }))));
  if (!r.figures.length) { body.append(h('div', { class: 'card empty' }, h('div', { class: 'art' }, icon('hash', 28)), h('div', null, t('fig.none')))); return; }
  const tbody = h('tbody');
  for (const f of r.figures) {
    tbody.append(h('tr', null, h('td', { class: 'fig' }, f.raw), h('td', null, t(`fig.kind.${f.kind}`)), h('td', { style: { 'white-space': 'nowrap' } }, refText(f.ref)),
      h('td', null, excerptNode(f.excerpt)), h('td', null, f.cited ? h('span', { class: 'chip', style: { color: 'var(--ok)' } }, t('yes')) : h('span', { class: 'faint' }, t('no')))));
  }
  body.append(h('div', { class: 'card', style: { overflow: 'hidden' } }, h('table', { class: 'data' },
    h('thead', null, h('tr', null, ...['figure', 'kind', 'where', 'context', 'source'].map((k) => h('th', null, t(`fig.col.${k}`))))), tbody)));
}

/* ------------------------------------------------------------- document */
function renderDocument(body) {
  const s = S.current;
  body.append(h('p', { class: 'muted', style: { 'margin-bottom': '14px' } }, t('doc.intro')));
  const card = h('div', { class: 'card' });
  for (const sec of s.sections.slice(0, 2000)) {
    const ref = { kind: sec.kind, index: sec.index };
    card.append(h('div', { class: 'doc-sec' },
      h('div', { class: 'lbl' }, refText(ref), sec.hidden ? h('span', { class: 'chip' }, icon('eyeoff', 12), t('doc.hidden')) : null),
      sec.title ? h('h3', { class: 'selectable' }, sec.title) : null,
      sec.body ? h('div', { class: 'doc-body' }, sec.body) : null,
      sec.notes ? h('details', { class: 'notes' }, h('summary', null, t('doc.notes')), h('div', { class: 'doc-body' }, sec.notes)) : null));
  }
  body.append(card);
}

/* ---------------------------------------------------------- panel / recheck */
async function switchPanel() {
  const s = S.current;
  let choice = S.personas.find((p) => p.id !== s.persona).id;
  const list = h('div', { class: 'panel-list', role: 'radiogroup' });
  const paint = () => {
    clear(list);
    for (const p of S.personas) {
      if (p.id === s.persona) continue;
      list.append(h('button', { class: 'panel-card', role: 'radio', 'aria-checked': choice === p.id ? 'true' : 'false', 'data-persona': p.id,
        onclick: () => { choice = p.id; paint(); } },
      h('span', { class: 'ico' }, icon(p.icon, 20)), h('span', null, h('div', { class: 'name' }, personaName(p)), h('div', { class: 'blurb' }, p.blurb[getLang()])),
      h('span', { class: 'tick' }, choice === p.id ? icon('check', 13) : null)));
    }
  };
  paint();
  const ok = await modal(() => ({
    title: t('switch.title'), icon: 'client', wide: true,
    body: [h('p', null, t('switch.body')), list],
    actions: [{ label: t('c.cancel'), value: false }, { label: t('switch.go'), kind: 'primary', value: true, id: 'switch-go' }],
  }));
  if (!ok) return;
  const r = await withProgress(choice, () => api.switchPanel({ sessionId: s.id, persona: choice, lang: s.questionLang || 'auto' }));
  if (r.error) { if (r.error.code !== 'cancelled') await errorDialog(r.error.code); return; }
  await showSession(r.session);
}

async function recheck(_e, pathOverride) {
  const s = S.current;
  const r = await withProgress(s.persona, () => api.recheck({ sessionId: s.id, path: pathOverride }));
  if (r.error) {
    if (r.error.code === 'cancelled') return;
    if (r.error.code === 'not_found') {
      await errorDialog('not_found', { actions: [{ label: t('err.locate'), onClick: async (close) => {
        close(true);
        const pick = await api.pickFile();
        if (pick && pick.file) recheck(null, pick.file.path);
      } }] });
      return;
    }
    await errorDialog(r.error.code, { ext: r.error.ext || '' });
    return;
  }
  S.current = r.session;
  if (!r.session.questions.some((q) => q.id === S.review.selected)) S.review.selected = r.session.questions[0] && r.session.questions[0].id;
  await refreshSessions();
  go('review');
  toast(t('recheck.done', r.delta), { timeout: 7000 });
}

/* ---------------------------------------------------------------- export */
async function exportDialog(directFormat) {
  const s = S.current;
  if (!s) return;
  let opts = { format: directFormat || 'pdf', includeNotes: true, includeFigures: true, includeDismissed: false };
  if (!directFormat) {
    const fmt = h('div', { class: 'seg', role: 'radiogroup' });
    const paintFmt = () => {
      clear(fmt);
      for (const f of ['pdf', 'html']) fmt.append(h('button', { 'aria-pressed': opts.format === f ? 'true' : 'false', 'data-format': f, onclick: () => { opts.format = f; paintFmt(); } }, t(`exp.${f}`)));
    };
    paintFmt();
    const cb = (key, label) => h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: opts[key], onchange: (e) => { opts[key] = e.target.checked; } }), label);
    const go2 = await modal(() => ({
      title: t('rev.export'), icon: 'download',
      body: [fmt, cb('includeNotes', t('q.answer')), cb('includeFigures', t('tab.figures')), cb('includeDismissed', t('f.dismissed'))],
      actions: [{ label: t('c.cancel'), value: false }, { label: t('rev.export'), kind: 'primary', value: true, id: 'export-go' }],
    }));
    if (!go2) return;
  }
  const r = await api.exportKit({ sessionId: s.id, ...opts });
  if (!r || r.canceled) return;
  if (r.error) { await errorDialog(r.error.code); return; }
  toast(t('exp.done'), { action: { label: t('exp.show'), run: () => api.revealExport(r.path) }, timeout: 8000 });
}

on('export', (fmt) => { if (S.current) exportDialog(fmt); });
