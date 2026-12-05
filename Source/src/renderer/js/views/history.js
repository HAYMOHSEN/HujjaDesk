// History: past reviews stored on this computer.
import { h, clear } from '../dom.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { S, api } from '../state.js';
import { toast, confirmDialog } from '../ui.js';
import { sessionRow, refreshSessions, rerender } from '../app.js';

let query = '';

export function renderHistory(el) {
  const page = h('div', { class: 'page' });
  page.append(h('div', { class: 'page-head' }, h('div', null, h('h1', null, t('hist.title')), h('p', { class: 'lead' }, t('hist.lead')))));
  if (!S.settings.keepHistory) page.append(h('div', { class: 'banner info' }, icon('info', 20), h('div', null, t('hist.off'))));
  const search = h('input', { type: 'search', id: 'hist-search', placeholder: t('hist.search'), 'aria-label': t('hist.search'), value: query, style: { 'max-width': '380px', 'margin-bottom': '14px' },
    oninput: (e) => { query = e.target.value; paintList(); } });
  page.append(search);
  const listHost = h('div');
  page.append(listHost);

  function paintList() {
    clear(listHost);
    const q = query.trim().toLowerCase();
    const items = S.sessions.filter((s) => !q || s.name.toLowerCase().includes(q));
    if (!items.length) {
      listHost.append(h('div', { class: 'card empty' }, h('div', { class: 'art' }, icon('history', 30)), h('div', null, t('hist.empty'))));
      return;
    }
    const card = h('div', { class: 'card list-card' });
    for (const s of items) {
      const del = h('button', { class: 'btn sm ghost danger', 'aria-label': `${t('hist.delete')} ${s.name}`, title: t('hist.delete'),
        onclick: async (e) => {
          e.stopPropagation();
          const ok = await confirmDialog({ title: t('hist.delete'), body: t('hist.confirm'), okLabel: t('c.delete'), danger: true });
          if (!ok) return;
          const result = await api.deleteSession(s.id);
          if (!result.ok) return toast(t('err.storage'), { kind: 'err' });
          if (S.current && S.current.id === s.id) S.current = null;
          await refreshSessions();
          toast(t('hist.deleted'));
          rerender();
        } }, icon('trash', 16));
      const score = h('div', { class: 'row' }, h('div', { class: 'mini-score' }, s.score === null ? '—' : String(s.score), h('small', null, t('rev.readiness'))), del);
      card.append(sessionRow(s, score));
    }
    listHost.append(card);
  }
  paintList();
  el.append(page);
}
