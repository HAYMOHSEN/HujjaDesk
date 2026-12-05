// Help: how it works, what each panel checks, limits and shortcuts.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { t, getLang } from '../i18n.js';
import { S } from '../state.js';
import { personaName } from '../labels.js';

export function renderHelp(el) {
  const page = h('div', { class: 'page' });
  page.append(h('div', { class: 'page-head' }, h('div', null, h('h1', null, t('help.title')), h('p', { class: 'lead' }, t('help.lead')))));
  page.append(h('div', { class: 'help-grid' }, ...[1, 2, 3].map((n) => h('div', { class: 'card help-step' },
    h('div', { class: 'n' }, String(n)), h('h3', null, t(`help.s${n}.t`)), h('p', { class: 'muted' }, t(`help.s${n}.d`))))));

  page.append(h('h2', { class: 'section-title', style: { 'margin-top': '28px' } }, icon('search', 18), t('help.rules.t')),
    h('div', { class: 'prose' }, h('ul', null, ...t('help.rules').map((r) => h('li', null, r)))));

  page.append(h('h2', { class: 'section-title', style: { 'margin-top': '28px' } }, icon('client', 18), t('help.panels.t')),
    h('div', { class: 'panels-help' }, ...S.personas.map((p) => h('div', { class: 'card' },
      h('div', { class: 'row' }, icon(p.icon, 18), h('b', null, personaName(p))),
      h('ul', null, ...p.pillars.map((x) => h('li', null, x.name[getLang()] || x.name.en)))))));

  page.append(h('h2', { class: 'section-title', style: { 'margin-top': '28px' } }, icon('info', 18), t('help.limits.t')),
    h('div', { class: 'prose' }, h('ul', null, ...t('help.limits').map((r) => h('li', null, r)))));

  page.append(h('h2', { class: 'section-title', style: { 'margin-top': '28px' } }, icon('keyboard', 18), t('help.keys.t')),
    h('div', { class: 'card', style: { 'max-width': '640px', overflow: 'hidden' } }, h('table', { class: 'data shortcuts' },
      h('tbody', null, ...t('help.keys').map(([k, d]) => h('tr', null, h('td', null, h('span', { class: 'kbd', style: { 'font-size': '12px' } }, k)), h('td', null, d)))))));
  el.append(page);
}
