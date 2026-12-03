'use strict';
/**
 * Builds the self-contained "Defense kit" HTML used for HTML export and PDF printing.
 * Every piece of document text is escaped. No scripts, no external resources.
 */
const { PERSONAS } = require('./engine/rules');
const { refLabel } = require('./engine/engine');

const T = {
  en: {
    kit: 'Defense kit', doc: 'Document', panel: 'Panel', date: 'Prepared', qlang: 'Questions in', english: 'English', arabic: 'Arabic',
    readiness: 'Readiness estimate', missing: 'Missing pillars', high: 'High-priority findings', medium: 'Medium findings', points: 'points',
    rehearsal: 'Rehearsal', ready: 'Ready', needsWork: 'Needs work', notStarted: 'Not started', dismissed: 'Dismissed',
    coverage: 'What the panel expects', covered: 'Covered', notCovered: 'Not found', where: 'Where',
    questions: 'Questions to prepare', why: 'Why they will ask', framework: 'Answer framework', yourAnswer: 'Your answer notes', also: 'Also on',
    figures: 'Figures index', figure: 'Figure', kind: 'Type', context: 'Context', sourced: 'Source cited',
    kinds: { percent: 'Percentage', currency: 'Money', multiplier: 'Multiplier', count: 'Count' },
    sev: { critical: 'Critical', high: 'High', medium: 'Medium', standard: 'Classic', custom: 'Yours' },
    yes: 'Yes', no: 'No',
    footer: 'Generated on this computer by HujjaDesk {v}. HujjaDesk reviews wording and structure with transparent rules; it does not verify facts. Check every figure yourself.',
    mine: 'Your question',
  },
  ar: {
    kit: 'دليل الاستعداد للمناقشة', doc: 'المستند', panel: 'اللجنة', date: 'تاريخ الإعداد', qlang: 'لغة الأسئلة', english: 'الإنجليزية', arabic: 'العربية',
    readiness: 'تقدير الجاهزية', missing: 'أركان مفقودة', high: 'ملاحظات عالية الأولوية', medium: 'ملاحظات متوسطة', points: 'نقطة',
    rehearsal: 'التدريب', ready: 'جاهز', needsWork: 'يحتاج عملاً', notStarted: 'لم يبدأ', dismissed: 'مستبعد',
    coverage: 'ما تتوقعه اللجنة', covered: 'موجود', notCovered: 'غير موجود', where: 'الموضع',
    questions: 'الأسئلة التي يجب التحضير لها', why: 'لماذا سيُطرح', framework: 'إطار الإجابة', yourAnswer: 'ملاحظات إجابتك', also: 'يظهر أيضاً في',
    figures: 'فهرس الأرقام', figure: 'الرقم', kind: 'النوع', context: 'السياق', sourced: 'المصدر مذكور',
    kinds: { percent: 'نسبة مئوية', currency: 'مبلغ مالي', multiplier: 'مضاعف', count: 'عدد' },
    sev: { critical: 'حرج', high: 'عالٍ', medium: 'متوسط', standard: 'معتاد', custom: 'سؤالك' },
    yes: 'نعم', no: 'لا',
    footer: 'أُنشئ على هذا الحاسوب بواسطة حُجّة دِسك {v}. يراجع حُجّة دِسك الصياغة والبنية بقواعد واضحة، ولا يتحقق من صحة الحقائق؛ تحقّق من كل رقم بنفسك.',
    mine: 'سؤالك',
  },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function excerptHtml(ex) {
  if (!ex || !ex.text) return '';
  const a = Math.max(0, Math.min(ex.start, ex.text.length));
  const b = Math.max(a, Math.min(ex.end, ex.text.length));
  return `${esc(ex.text.slice(0, a))}<mark>${esc(ex.text.slice(a, b))}</mark>${esc(ex.text.slice(b))}`;
}

function refsHtml(refs, lang, t) {
  if (!refs || !refs.length) return '';
  const first = refs[0];
  const title = first.title ? ` · ${esc(first.title.slice(0, 80))}` : '';
  let s = `<span class="ref">${esc(cap(refLabel(first, lang)))}${title}</span>`;
  if (refs.length > 1) s += `<span class="ref muted">${esc(t.also)}: ${refs.slice(1).map((r) => esc(refLabel(r, lang))).join(lang === 'ar' ? '، ' : ', ')}</span>`;
  return s;
}

function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

const MARK_SVG = '<svg width="34" height="34" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#151821"/><path d="M14 18a8 8 0 0 1 8-8h22a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H27l-9 8v-8.4A8 8 0 0 1 14 34z" fill="#F26B1D"/><path d="M27.5 21.5a5.5 5.5 0 1 1 7.6 5.1c-1.6.7-2.6 1.6-2.6 3.4v1" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="32.5" cy="37" r="2.4" fill="#fff"/></svg>';

/**
 * @param {object} session
 * @param {object} opts {includeNotes, includeFigures, includeDismissed, version, fonts:{regular, bold} base64 woff2}
 */
function buildReportHtml(session, opts = {}) {
  const r = session.report;
  const lang = session.lang === 'ar' ? 'ar' : 'en';
  const t = T[lang];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const persona = PERSONAS[session.persona] || PERSONAS.academic;
  const qs = (session.questions || []).filter((q) => opts.includeDismissed || q.status !== 'dismissed');
  const active = (session.questions || []).filter((q) => q.status !== 'dismissed');
  const ready = active.filter((q) => q.status === 'ready').length;
  const needs = active.filter((q) => q.status === 'needs-work').length;
  const fmtDate = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-JO-u-nu-latn' : 'en-GB', { dateStyle: 'long', timeStyle: 'short' }).format(new Date());

  // opts.fonts: [{weight, range, b64}] — embedded so the kit looks the same on any computer
  const fontFace = Array.isArray(opts.fonts)
    ? opts.fonts.map((f) => `@font-face{font-family:'HDPlex';src:url(data:font/woff2;base64,${f.b64}) format('woff2');font-weight:${Number(f.weight) || 400};unicode-range:${String(f.range).replace(/[^U+0-9A-Fa-f,\-]/g, '')};}`).join('\n')
    : '';

  const statusLabel = (q) => ({ ready: t.ready, 'needs-work': t.needsWork, dismissed: t.dismissed }[q.status] || t.notStarted);

  const qCards = qs.map((q, i) => {
    const sev = q.origin === 'user' ? 'custom' : q.severity;
    const notes = opts.includeNotes !== false && q.notes && q.notes.trim()
      ? `<div class="block notes"><div class="lbl">${esc(t.yourAnswer)}</div><div class="pre">${esc(q.notes.trim())}</div></div>` : '';
    const why = q.excerpt ? `<div class="block why"><div class="lbl">${esc(t.why)}</div><div>${excerptHtml(q.excerpt)}</div></div>`
      : (q.why ? `<div class="block why"><div class="lbl">${esc(t.why)}</div><div>${esc(q.why)}</div></div>` : '');
    const fw = q.defense ? `<div class="block fw"><div class="lbl">${esc(t.framework)}</div><div>${esc(q.defense)}</div></div>` : '';
    return `<article class="q sev-${sev}">
      <header><span class="num">${i + 1}</span><span class="badge b-${sev}">${esc(t.sev[sev] || sev)}</span><span class="cat">${esc(q.origin === 'user' ? t.mine : q.category)}</span><span class="status s-${esc(q.status)}">${esc(statusLabel(q))}</span></header>
      <div class="refs">${refsHtml(q.refs, lang, t)}</div>
      <p class="qt">${esc(q.question)}</p>${why}${fw}${notes}</article>`;
  }).join('\n');

  const cov = (r.coverage || []).map((c) => `<tr><td>${esc(c.name[lang])}</td><td class="${c.covered ? 'ok' : 'no'}">${c.covered ? '✓ ' + esc(t.covered) : '✗ ' + esc(t.notCovered)}</td><td>${c.where.map((w) => esc(cap(refLabel(w.ref, lang)))).join(lang === 'ar' ? '، ' : ', ')}</td></tr>`).join('');

  const figs = opts.includeFigures !== false && r.figures && r.figures.length
    ? `<section><h2>${esc(t.figures)}</h2><table><thead><tr><th>${esc(t.figure)}</th><th>${esc(t.kind)}</th><th>${esc(t.where)}</th><th>${esc(t.context)}</th><th>${esc(t.sourced)}</th></tr></thead><tbody>${
      r.figures.slice(0, 300).map((f) => `<tr><td class="fig">${esc(f.raw)}</td><td>${esc(t.kinds[f.kind] || f.kind)}</td><td>${esc(cap(refLabel(f.ref, lang)))}</td><td class="ctx">${excerptHtml(f.excerpt)}</td><td>${f.cited ? esc(t.yes) : esc(t.no)}</td></tr>`).join('')
    }</tbody></table></section>` : '';

  const bd = r.readiness.breakdown;
  const label = { missing: t.missing, high: t.high, medium: t.medium };

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.kit)} — ${esc(session.file ? session.file.name : '')}</title>
<style>
${fontFace}
:root{--ink:#151821;--muted:#5b606b;--line:#e3e0da;--paper:#fff;--soft:#f6f5f2;--ember:#c2410c;}
*{box-sizing:border-box}
body{margin:0;background:var(--soft);color:var(--ink);font:14px/1.65 'HDPlex','Segoe UI','Tahoma',sans-serif;}
.wrap{max-width:900px;margin:0 auto;padding:28px 24px 40px}
.top{display:flex;gap:14px;align-items:center;background:var(--ink);color:#fff;border-radius:16px;padding:20px 22px}
.top h1{margin:0;font-size:22px;line-height:1.3}
.top .meta{color:#c9ccd3;font-size:13px}
.grid{display:grid;grid-template-columns:200px 1fr;gap:16px;margin:18px 0}
.card{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.score{font-size:46px;font-weight:700;color:var(--ember);line-height:1}
.score small{font-size:16px;color:var(--muted)}
.kv{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;font-size:13px}
.kv b{font-weight:700}
h2{font-size:17px;margin:26px 0 10px}
table{width:100%;border-collapse:collapse;background:var(--paper);border:1px solid var(--line);border-radius:12px;overflow:hidden;font-size:13px}
th,td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:start;vertical-align:top}
th{background:#faf9f7;font-weight:700}
td.ok{color:#047857;font-weight:700} td.no{color:#b91c1c;font-weight:700}
td.fig{font-weight:700;white-space:nowrap} td.ctx{color:var(--muted)}
.q{background:var(--paper);border:1px solid var(--line);border-inline-start:5px solid #2563eb;border-radius:12px;padding:14px 16px;margin:0 0 12px;break-inside:avoid;page-break-inside:avoid}
.q.sev-critical{border-inline-start-color:#dc2626}.q.sev-high{border-inline-start-color:#d97706}.q.sev-standard{border-inline-start-color:#7c3aed}.q.sev-custom{border-inline-start-color:#0f766e}
.q header{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12px}
.num{font-weight:700;color:var(--muted)}
.badge{border-radius:999px;padding:1px 9px;font-weight:700;color:#fff;background:#2563eb}
.b-critical{background:#dc2626}.b-high{background:#b45309}.b-standard{background:#6d28d9}.b-custom{background:#0f766e}
.cat{font-weight:700}
.status{margin-inline-start:auto;color:var(--muted)} .s-ready{color:#047857;font-weight:700} .s-needs-work{color:#b45309;font-weight:700}
.refs{font-size:12px;color:var(--muted);margin-top:4px;display:flex;gap:10px;flex-wrap:wrap}
.qt{font-size:16px;font-weight:700;margin:8px 0}
.block{border-radius:9px;padding:8px 12px;margin-top:8px;font-size:13px}
.why{background:#f6f5f2}.fw{background:#ecfdf5;color:#064e3b}.notes{background:#fff7ed;color:#7c2d12}
.lbl{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;opacity:.8;margin-bottom:2px}
:lang(ar) .lbl{text-transform:none;letter-spacing:0}
.pre{white-space:pre-wrap}
mark{background:#fde68a;color:inherit;border-radius:3px;padding:0 2px}
.foot{margin-top:24px;font-size:11px;color:var(--muted)}
.muted{color:var(--muted)}
@page{size:A4;margin:14mm}
@media print{body{background:#fff}.wrap{padding:0;max-width:none}.top{-webkit-print-color-adjust:exact;print-color-adjust:exact}.badge,.b-critical,.b-high,.b-standard,.b-custom,mark,.fw,.why,.notes,td.ok,td.no{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head>
<body><div class="wrap">
<div class="top">${MARK_SVG}<div><h1>${esc(t.kit)} · ${esc(session.file ? session.file.name : '')}</h1>
<div class="meta">${esc(t.panel)}: ${esc(persona.name[lang])} · ${esc(t.date)}: ${esc(fmtDate)} · ${esc(t.qlang)}: ${esc(lang === 'ar' ? t.arabic : t.english)}</div></div></div>
<div class="grid">
  <div class="card"><div class="muted">${esc(t.readiness)}</div><div class="score">${r.readiness.score}<small>/100</small></div></div>
  <div class="card"><div class="kv">
    ${bd.map((b) => `<span>${esc(label[b.key])}</span><b>${b.count}${b.of ? ` / ${b.of}` : ''} (−${b.points} ${esc(t.points)})</b>`).join('')}
    <span>${esc(t.rehearsal)}</span><b>${esc(t.ready)} ${ready} · ${esc(t.needsWork)} ${needs} · ${esc(t.notStarted)} ${active.length - ready - needs}</b>
  </div></div>
</div>
<section><h2>${esc(t.coverage)}</h2><table><thead><tr><th>${esc(t.panel)}</th><th></th><th>${esc(t.where)}</th></tr></thead><tbody>${cov}</tbody></table></section>
<section><h2>${esc(t.questions)} (${qs.length})</h2>${qCards}</section>
${figs}
<p class="foot">${esc(t.footer.replace('{v}', opts.version || ''))}</p>
</div></body></html>`;
}

module.exports = { buildReportHtml, esc };
