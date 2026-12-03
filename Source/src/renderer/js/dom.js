// Tiny DOM helpers. Text is always set with textContent — document text can never become markup.

export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'style' && typeof v === 'object') for (const [sk, sv] of Object.entries(v)) el.style.setProperty(sk, sv);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  append(el, children);
  return el;
}

export function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

/** Renders an excerpt with the trigger highlighted. */
export function excerptNode(ex, cls = 'excerpt') {
  const p = h('div', { class: cls });
  if (!ex || !ex.text) return p;
  const a = Math.max(0, Math.min(ex.start, ex.text.length));
  const b = Math.max(a, Math.min(ex.end, ex.text.length));
  append(p, [ex.text.slice(0, a), h('mark', null, ex.text.slice(a, b)), ex.text.slice(b)]);
  return p;
}

export function debounce(fn, ms) {
  let tmr = null;
  const d = (...args) => { clearTimeout(tmr); tmr = setTimeout(() => { tmr = null; fn(...args); }, ms); };
  d.flush = (...args) => { if (tmr) { clearTimeout(tmr); tmr = null; fn(...args); } };
  return d;
}
