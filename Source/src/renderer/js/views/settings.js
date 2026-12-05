// Settings.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { S, api, emit } from '../state.js';
import { toast, confirmDialog, modal } from '../ui.js';
import { personaName } from '../labels.js';
import { rerender, refreshSessions } from '../app.js';

async function save(patch) {
  const r = await api.setSettings(patch);
  if (r && r.settings) {
    emit('settings', r.settings);
    if (r.sessions) S.sessions = r.sessions;
    toast(t('set.saved'), { timeout: 1600 });
  } else {
    rerender();
    toast(t('err.storage'), { kind: 'err' });
  }
  return r;
}

function row(title, desc, ctl) {
  const input = ctl instanceof Element && (ctl.matches('select') ? ctl : ctl.querySelector('input'));
  if (input) input.setAttribute('aria-label', title);
  return h('div', { class: 'set-row' }, h('div', null, h('div', { class: 't' }, title), desc ? h('div', { class: 'd' }, desc) : null), h('div', { class: 'ctl' }, ctl));
}

function select(id, value, options, onChange) {
  return h('select', { id, onchange: (e) => onChange(e.target.value) }, ...options.map(([v, label]) => h('option', { value: String(v), selected: String(value) === String(v) }, label)));
}

function toggle(id, checked, onChange) {
  return h('label', { class: 'switch' }, h('input', { type: 'checkbox', id, checked, onchange: (e) => onChange(e.target.checked) }));
}

export function renderSettings(el) {
  const st = S.settings;
  const page = h('div', { class: 'page' });
  page.append(h('div', { class: 'page-head' }, h('div', null, h('h1', null, t('set.title')))));
  const wrap = h('div', { class: 'settings' });

  wrap.append(h('section', { class: 'set-group' }, h('h2', null, icon('sun', 18), t('set.appearance')), h('div', { class: 'card' },
    row(t('set.theme'), t('set.theme.d'), select('set-theme', st.theme, [['system', t('theme.system')], ['light', t('theme.light')], ['dark', t('theme.dark')]], (v) => save({ theme: v }))),
    row(t('set.lang'), t('set.lang.d'), select('set-lang', st.uiLang === null ? 'system' : st.uiLang, [['system', t('lang.system')], ['en', 'English'], ['ar', 'العربية']],
      (v) => save({ uiLang: v === 'system' ? null : v }))))));

  wrap.append(h('section', { class: 'set-group' }, h('h2', null, icon('review', 18), t('set.defaults')), h('div', { class: 'card' },
    row(t('set.panel'), null, select('set-panel', st.persona, S.personas.map((p) => [p.id, personaName(p)]), (v) => { S.pending.persona = v; save({ persona: v }); })),
    row(t('set.qlang'), null, select('set-qlang', st.questionLang, [['auto', t('opt.auto')], ['en', t('opt.en')], ['ar', t('opt.ar')]], (v) => { S.pending.lang = v; save({ questionLang: v }); })),
    row(t('set.count'), null, select('set-count', st.maxQuestions, [10, 20, 30, 50].map((v) => [v, String(v)]), (v) => { S.pending.count = Number(v); save({ maxQuestions: Number(v) }); })),
    row(t('set.notes'), t('opt.notes.help'), toggle('set-notes', st.includeNotes, (v) => { S.pending.notes = v; save({ includeNotes: v }); })))));

  wrap.append(h('section', { class: 'set-group' }, h('h2', null, icon('timer', 18), t('set.rehearsal')), h('div', { class: 'card' },
    row(t('set.timer'), null, select('set-timer', st.timerSeconds, [30, 60, 90, 120, 180].map((v) => [v, `${v}s`]), (v) => save({ timerSeconds: Number(v) }))),
    row(t('set.sound'), null, toggle('set-sound', st.timeUpSound, (v) => save({ timeUpSound: v }))))));

  wrap.append(h('section', { class: 'set-group' }, h('h2', null, icon('shield', 18), t('set.privacy')), h('div', { class: 'card' },
    row(t('set.history'), t('set.history.d'), toggle('set-history', st.keepHistory, async (v) => { await save({ keepHistory: v }); await refreshSessions(); })),
    row(t('set.deleteAll'), t('set.deleteAll.d'), h('button', { class: 'btn danger', id: 'delete-all', onclick: async () => {
      const ok = await confirmDialog({ title: t('set.deleteAll'), body: t('set.deleteAll.confirm'), okLabel: t('c.delete'), danger: true });
      if (!ok) return;
      const result = await api.deleteAllSessions();
      if (!result.ok) return toast(t('err.storage'), { kind: 'err' });
      S.current = null;
      await refreshSessions();
      toast(t('set.deleted'));
      rerender();
    } }, icon('trash', 16), t('set.deleteAll'))),
    row(t('set.location'), null, h('span', { class: 'faint selectable', style: { 'font-size': '12px', 'word-break': 'break-all', 'text-align': 'end' } }, S.boot.dataDir)))));

  wrap.append(h('section', { class: 'set-group' }, h('h2', null, icon('info', 18), t('set.diag')), h('div', { class: 'card' },
    row(t('set.diag'), t('set.diag.d'), [
      h('button', { class: 'btn', onclick: () => api.openLogs() }, icon('folder', 16), t('set.logs')),
      h('button', { class: 'btn', id: 'copy-diag', onclick: async () => { await api.diagnostics(); toast(t('set.diag.copied')); } }, icon('copy', 16), t('set.copyDiag'))]))));

  wrap.append(h('section', { class: 'set-group' }, h('h2', null, icon('help', 18), t('set.about')), h('div', { class: 'card pad', style: { display: 'grid', gap: '12px' } },
    h('div', { class: 'row' }, h('img', { src: 'img/icon-256.png', alt: '', style: { width: '48px', height: '48px', 'border-radius': '12px' } }),
      h('div', null, h('div', { style: { 'font-weight': '700', 'font-size': '16px' } }, `${t('app.name')} · HujjaDesk`), h('div', { class: 'faint' }, `${t('about.version', { v: S.boot.version })} · ${t('about.by')}`))),
    h('p', { class: 'muted' }, t('about.offline')),
    h('div', { class: 'row wrap' },
      h('button', { class: 'btn', onclick: () => api.openExternal('privacy') }, icon('shield', 16), t('about.privacy')),
      h('button', { class: 'btn', onclick: () => api.openExternal('website') }, icon('globe', 16), t('about.website')),
      h('button', { class: 'btn', onclick: () => api.openExternal('support') }, icon('mail', 16), t('about.support')),
      h('button', { class: 'btn ghost', onclick: () => modal(() => ({ title: t('about.notices'), icon: 'info', body: h('p', null, t('about.notices.body')), actions: [{ label: t('c.close'), kind: 'primary' }] })) }, t('about.notices'))))));

  page.append(wrap);
  el.append(page);
}
