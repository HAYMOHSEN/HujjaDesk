// Shared UI components: toasts, dialogs, gauge, timer ring.
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { t } from './i18n.js';

let toastHost = null;
export function toast(message, { kind = 'ok', action = null, timeout = 4500 } = {}) {
  if (!toastHost) {
    toastHost = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    document.body.append(toastHost);
  }
  const el = h('div', { class: `toast ${kind === 'err' ? 'err' : ''}` },
    h('span', { class: 'ti' }, icon(kind === 'err' ? 'warning' : 'check', 18)),
    h('span', { class: 'grow' }, message));
  if (action) el.append(h('button', { onclick: () => { action.run(); el.remove(); } }, action.label));
  const x = h('button', { class: 'x', 'aria-label': t('c.close'), onclick: () => el.remove() }, icon('x', 16));
  el.append(x);
  toastHost.append(el);
  if (timeout) setTimeout(() => el.remove(), timeout);
  return el;
}

const openDialogs = [];
/**
 * Generic modal dialog. Returns a promise with the value passed to close().
 * build(close) returns {title, body: Node|Node[], actions: [{label, kind, value, onClick}] , icon, wide}
 */
export function modal(build) {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement;
    let closed = false;
    const overlay = h('div', { class: 'overlay' });
    const close = (v) => {
      if (closed) return;
      closed = true;
      overlay.remove();
      document.removeEventListener('keydown', onKey, true);
      openDialogs.splice(openDialogs.indexOf(overlay), 1);
      if (prevFocus && prevFocus.focus) prevFocus.focus();
      resolve(v);
    };
    const spec = build(close);
    const titleId = `dlg-${Math.random().toString(36).slice(2)}`;
    const dlg = h('div', { class: `dialog ${spec.wide ? 'wide' : ''} ${spec.cls || ''}`, role: spec.alert ? 'alertdialog' : 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId });
    if (spec.raw) {
      dlg.append(...[].concat(spec.raw));
    } else {
      const head = h('div', { class: 'dialog-head' });
      if (spec.icon) head.append(h('div', { class: `icon-wrap ${spec.iconKind || 'info'}` }, icon(spec.icon, 22)));
      head.append(h('h2', { id: titleId }, spec.title || ''));
      dlg.append(head, h('div', { class: 'dialog-body' }, ...[].concat(spec.body || [])));
      const foot = h('div', { class: 'dialog-foot' });
      for (const a of spec.actions || []) {
        const b = h('button', { class: `btn ${a.kind || ''}`, onclick: () => (a.onClick ? a.onClick(close) : close(a.value)) }, a.label);
        if (a.disabled) b.disabled = true;
        if (a.id) b.id = a.id;
        foot.append(b);
      }
      dlg.append(foot);
    }
    overlay.append(dlg);
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay && spec.dismissable !== false) close(undefined); });
    const onKey = (e) => {
      if (openDialogs[openDialogs.length - 1] !== overlay) return;
      if (e.key === 'Escape' && spec.dismissable !== false) { e.preventDefault(); e.stopPropagation(); close(undefined); }
      if (e.key === 'Tab') {
        const f = [...dlg.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0]; const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    document.body.append(overlay);
    openDialogs.push(overlay);
    requestAnimationFrame(() => {
      const target = dlg.querySelector('[autofocus]') || dlg.querySelector('.dialog-foot .btn.primary') || dlg.querySelector('button, input, textarea, select');
      if (target) target.focus();
    });
    if (spec.onOpen) spec.onOpen(dlg, close);
  });
}

export function isDialogOpen() { return openDialogs.length > 0; }

export function confirmDialog({ title, body, okLabel, danger = false }) {
  return modal(() => ({
    title, icon: danger ? 'trash' : 'info', iconKind: danger ? 'err' : 'info', alert: true,
    body: h('p', null, body),
    actions: [{ label: t('c.cancel'), value: false }, { label: okLabel || t('c.ok'), kind: danger ? 'danger solid' : 'primary', value: true }],
  }));
}

export function errorDialog(code, extra = {}) {
  const key = `err.${code}`;
  const msg = t(key, extra);
  return modal(() => ({
    title: t('err.title'), icon: 'warning', iconKind: 'err', alert: true,
    body: h('p', null, msg === key ? t('err.internal') : msg),
    actions: [...(extra.actions || []), { label: t('c.ok'), kind: 'primary', value: true }],
  }));
}

const RING_R = 44;
export function gauge(score) {
  const C = 2 * Math.PI * RING_R;
  const color = score >= 75 ? 'var(--ok)' : score >= 50 ? 'var(--high)' : 'var(--critical)';
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 104 104');
  svg.setAttribute('aria-hidden', 'true');
  const track = document.createElementNS(ns, 'circle');
  track.setAttribute('class', 'track'); track.setAttribute('cx', '52'); track.setAttribute('cy', '52'); track.setAttribute('r', String(RING_R));
  const bar = document.createElementNS(ns, 'circle');
  bar.setAttribute('class', 'bar'); bar.setAttribute('cx', '52'); bar.setAttribute('cy', '52'); bar.setAttribute('r', String(RING_R));
  bar.setAttribute('stroke', color);
  bar.setAttribute('stroke-dasharray', String(C));
  bar.setAttribute('stroke-dashoffset', String(C));
  svg.append(track, bar);
  requestAnimationFrame(() => requestAnimationFrame(() => bar.setAttribute('stroke-dashoffset', String(C * (1 - score / 100)))));
  return h('div', { class: 'gauge', role: 'img', 'aria-label': `${t('rev.readiness')}: ${score} / 100` },
    svg, h('div', { class: 'val' }, h('div', null, h('b', null, String(score)), h('span', null, t('rev.readiness.of')))));
}

export function timerRing() {
  const R = 88; const C = 2 * Math.PI * R;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('aria-hidden', 'true');
  const track = document.createElementNS(ns, 'circle');
  track.setAttribute('class', 'track'); track.setAttribute('cx', '100'); track.setAttribute('cy', '100'); track.setAttribute('r', String(R));
  const bar = document.createElementNS(ns, 'circle');
  bar.setAttribute('class', 'bar'); bar.setAttribute('cx', '100'); bar.setAttribute('cy', '100'); bar.setAttribute('r', String(R));
  bar.setAttribute('stroke-dasharray', String(C)); bar.setAttribute('stroke-dashoffset', '0');
  svg.append(track, bar);
  const valB = h('b', null, '01:00');
  const valS = h('span', null, t('reh.remaining'));
  const el = h('div', { class: 'timer', role: 'timer', 'aria-live': 'off' }, svg, h('div', { class: 'val' }, valB, valS));
  return {
    el,
    set(remaining, total) {
      const over = remaining < 0;
      const abs = Math.abs(remaining);
      const m = Math.floor(abs / 60); const s = abs % 60;
      valB.textContent = `${over ? '+' : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      valS.textContent = over ? t('reh.over') : t('reh.remaining');
      const frac = over ? 1 : 1 - remaining / total;
      bar.setAttribute('stroke-dashoffset', String(C * frac));
      el.classList.toggle('warn', !over && remaining <= Math.min(10, total / 4));
      el.classList.toggle('over', over);
    },
  };
}

export { clear };
