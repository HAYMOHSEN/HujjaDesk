'use strict';
/**
 * HujjaDesk review engine — fully offline, deterministic, explainable.
 *
 * Given the sections of a deck / thesis / proposal and a reviewer panel, it
 *  1. checks which pillars that panel expects are covered (and where),
 *  2. finds wording a reviewer will challenge (absolute claims, vague magnitudes,
 *     comparisons without a baseline, uncited evidence, assumptions, vague timing,
 *     hedges, text-heavy slides),
 *  3. indexes every figure and flags figures with the same label but different values,
 *  4. ranks everything into a capped list of questions with answer frameworks,
 *  5. computes a transparent readiness estimate.
 */
const { normalizeWithMap, arabicRatio, wordCount } = require('../normalize');
const { findAll, hasAny } = require('./matcher');
const { extractFigures } = require('./figures');
const R = require('./rules');

const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, standard: 3 };
const LANGS = new Set(['en', 'ar']);

function fnv(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

function fill(tpl, vars) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

function capFirst(s, lang) {
  if (lang !== 'en' || !s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function refLabel(ref, lang) {
  if (!ref) return R.REF_LABELS.whole[lang];
  const t = R.REF_LABELS[ref.kind] || R.REF_LABELS.section;
  let s = fill(t[lang], { n: ref.index });
  if (ref.part === 'notes') s += R.REF_LABELS.notes[lang];
  return s;
}

/** Sentence-sized excerpt around [oStart,oEnd) of the original text. */
function excerptAround(original, oStart, oEnd, maxLen = 240) {
  const isStop = (ch, next) => ch === '\n' || ch === '؟' || ch === '!' || ch === '?' || ch === '؛'
    || (ch === '.' && (next === undefined || /\s/.test(next)));
  let a = oStart;
  while (a > 0 && !isStop(original[a - 1], original[a]) && oStart - a < maxLen) a--;
  let b = oEnd;
  while (b < original.length && !isStop(original[b], original[b + 1]) && b - oEnd < maxLen) b++;
  if (b < original.length && original[b] !== '\n') b++; // include the terminator
  let text = original.slice(a, b);
  let hs = oStart - a;
  let he = oEnd - a;
  // trim leading whitespace
  const lead = text.length - text.trimStart().length;
  text = text.trimStart(); hs -= lead; he -= lead;
  text = text.trimEnd();
  if (text.length > maxLen) {
    const half = Math.floor((maxLen - (he - hs)) / 2);
    let from = Math.max(0, hs - half);
    let to = Math.min(text.length, he + half);
    const pre = from > 0 ? '… ' : '';
    const post = to < text.length ? ' …' : '';
    const t2 = pre + text.slice(from, to) + post;
    hs = hs - from + pre.length; he = he - from + pre.length;
    text = t2;
  }
  hs = Math.max(0, Math.min(hs, text.length));
  he = Math.max(hs, Math.min(he, text.length));
  return { text, start: hs, end: he };
}

function sentenceBounds(norm, s, e) {
  const stop = i => /[!?;\r\n]/.test(norm[i]) ||
    (norm[i] === '.' && (i + 1 === norm.length || /\s/.test(norm[i + 1])));
  let a = s;
  while (a > 0 && !stop(a - 1) && s - a < 400) a--;
  let b = e;
  while (b < norm.length && !stop(b) && b - e < 400) b++;
  return [a, b];
}

function hasLocalCitation(norm, a, b) {
  if (R.CITATION_MARKERS.some(re => re.test(norm.slice(a, b)))) return true;
  // An explicit source caption immediately after a claim can supply its citation.
  return /^[.!?;\r\n]\s*(?:sources?|references?|ref\.|المصدر|المصادر|المرجع|المراجع|مرجع)\s*[:：][ \t]*[\p{L}\p{N}[(]/u.test(norm.slice(b, b + 100));
}

function explicitlyMissing(norm, hit) {
  const before = norm.slice(Math.max(0, hit.start - 60), hit.start);
  const after = norm.slice(hit.end, hit.end + 60);
  return /(?:^|[^\p{L}])(?:no|without|لم (?:نحدد|يحدد|نضع)|لا (?:توجد|يوجد|نملك))[\t ]+$/u.test(before) ||
    /^[ \t]*[:：-]?[ \t]*(?:(?:is |was )?(?:tbd|missing|undetermined|not (?:yet )?(?:defined|allocated|available))|غير (?:محدده?|متاحه?))(?=$|[^\p{L}])/u.test(after);
}

/**
 * @param {object} input
 * @param {string} input.docName
 * @param {string} [input.docType] pptx|docx|pdf|txt|md|odp|odt
 * @param {Array<{index:number,kind:string,title:string,body:string,notes?:string,hidden?:boolean}>} input.sections
 * @param {string} input.persona
 * @param {'en'|'ar'|'auto'} [input.lang]
 * @param {number} [input.maxQuestions]
 * @param {boolean} [input.includeNotes]
 */
function analyze(input) {
  const persona = R.PERSONAS[input.persona] ? input.persona : 'academic';
  const sections = Array.isArray(input.sections) ? input.sections : [];
  const includeNotes = input.includeNotes !== false;
  const maxQuestions = Math.max(5, Math.min(60, Number(input.maxQuestions) || 20));

  const allText = sections.map((s) => `${s.title || ''}\n${s.body || ''}\n${includeNotes ? s.notes || '' : ''}`).join('\n');
  const ratio = arabicRatio(allText);
  const docLang = ratio >= 0.3 ? 'ar' : 'en';
  const lang = LANGS.has(input.lang) ? input.lang : docLang;

  /* ---- segments ---- */
  const segments = [];
  for (const s of sections) {
    const titleBody = [s.title, s.body].filter((x) => x && x.trim()).join('\n');
    if (titleBody.trim()) {
      const { norm, map } = normalizeWithMap(titleBody);
      segments.push({ sec: s, part: 'body', text: titleBody, norm, map });
    }
    if (includeNotes && s.notes && s.notes.trim()) {
      const { norm, map } = normalizeWithMap(s.notes);
      segments.push({ sec: s, part: 'notes', text: s.notes, norm, map });
    }
  }
  const refOf = (seg) => ({ kind: seg.sec.kind, index: seg.sec.index, title: (seg.sec.title || '').slice(0, 120), part: seg.part, hidden: !!seg.sec.hidden });

  /* ---- 1. pillars ---- */
  const coverage = [];
  const missing = [];
  for (const p of R.PILLARS[persona]) {
    const found = [];
    for (const seg of segments) {
      const hits = findAll(p.terms, seg.norm);
      const h = hits.find(hit => !explicitlyMissing(seg.norm, hit));
      if (h) {
        found.push({ ref: refOf(seg), excerpt: excerptAround(seg.text, seg.map[h.start], seg.map[h.end - 1] + 1, 160) });
        if (found.length >= 4) break;
      }
    }
    coverage.push({ id: p.id, name: p.name, covered: found.length > 0, where: found });
    if (!found.length) missing.push(p);
  }

  /* ---- 2. wording detectors ---- */
  const findings = []; // non-critical candidates
  const byKey = new Map();
  const addFinding = (f) => {
    const existing = byKey.get(f.key);
    if (existing) {
      if (!existing.refs.some((r) => r.index === f.refs[0].index && r.part === f.refs[0].part) && existing.refs.length < 12) {
        existing.refs.push(f.refs[0]);
      }
      return;
    }
    byKey.set(f.key, f);
    findings.push(f);
  };

  for (const seg of segments) {
    const titleLen = seg.part === 'body' && seg.sec.title && seg.sec.body ? seg.sec.title.length : 0;
    for (const [type, det] of Object.entries(R.DETECTORS)) {
      const hits = findAll(det.terms, seg.norm);
      // prefer a match in the body text over the slide/section title
      if (titleLen) hits.sort((x, y) => (seg.map[x.start] < titleLen) - (seg.map[y.start] < titleLen) || x.start - y.start);
      for (const h of hits) {
        const [sa, sb] = sentenceBounds(seg.norm, h.start, h.end);
        const sentence = seg.norm.slice(sa, sb);
        if (type === 'intensifier') {
          if (/\d/.test(sentence)) continue;
          if (/(statistically|احصائيا)\s*$/u.test(seg.norm.slice(Math.max(0, h.start - 20), h.start))) continue;
        }
        if (type === 'comparative' && hasAny(det.baselineMarkers, sentence)) continue;
        if (type === 'evidence' && hasLocalCitation(seg.norm, sa, sb)) continue;
        if (type === 'superlative' && /(?:^|\s)(?:not|isn't|is not|ليس|ليست|غير)\s*$/u.test(seg.norm.slice(Math.max(0, h.start - 10), h.start))) continue;
        const oS = seg.map[h.start];
        const oE = seg.map[h.end - 1] + 1;
        const term = seg.text.slice(oS, oE).trim();
        addFinding({
          type,
          severity: det.severity,
          key: `${type}|${h.text.replace(/\s+/g, ' ')}`,
          term,
          refs: [refOf(seg)],
          excerpt: excerptAround(seg.text, oS, oE),
          order: seg.sec.index,
        });
        break; // one finding per detector per segment
      }
    }

    // text-heavy slides (presentations only, visible text)
    if (seg.part === 'body' && (seg.sec.kind === 'slide') && !seg.sec.hidden) {
      const wc = wordCount(seg.sec.body || '');
      if (wc > R.DENSE.wordLimit) {
        addFinding({ type: 'dense', severity: R.DENSE.severity, key: `dense|${seg.sec.index}`, term: '', count: wc, refs: [refOf(seg)], excerpt: null, order: seg.sec.index });
      }
    }
  }

  /* ---- 3. figures ---- */
  const figures = [];
  for (const seg of segments) {
    const figs = extractFigures(seg.norm, seg.map, seg.text);
    for (const f of figs) {
      const cited = hasLocalCitation(seg.norm, ...sentenceBounds(seg.norm, f.start, f.end));
      figures.push({ ...f, ref: refOf(seg), cited, excerpt: excerptAround(seg.text, f.origStart, f.origEnd, 180) });
    }
  }
  // possible inconsistencies: same kind/currency, one label is the tail of the other ("TAM" ~ "market size TAM"),
  // different values on different sections
  const isTail = (a, b) => {
    const [s1, l1] = a.length <= b.length ? [a, b] : [b, a];
    if (!s1.length || !s1.some((t) => t.length >= 3)) return false;
    for (let i = 1; i <= s1.length; i++) if (s1[s1.length - i] !== l1[l1.length - i]) return false;
    return true;
  };
  const comparable = figures.filter((f) => f.labelTokens.length && f.kind !== 'multiplier' && !(f.kind === 'count' && f.value < 1000)).slice(0, 500);
  const inconsistencies = [];
  const usedPair = new Set();
  for (let i = 0; i < comparable.length && inconsistencies.length < 4; i++) {
    const a = comparable[i];
    for (let j = i + 1; j < comparable.length; j++) {
      const b = comparable[j];
      if (a.kind !== b.kind || a.currency !== b.currency || a.ref.index === b.ref.index) continue;
      if (Math.abs(a.value - b.value) <= Math.max(1e-9, Math.abs(a.value) * 0.005)) continue;
      if (!isTail(a.labelTokens, b.labelTokens)) continue;
      const key = `${a.kind}|${a.currency}|${(a.labelTokens.length <= b.labelTokens.length ? a : b).labelTokens.join(' ')}`;
      if (usedPair.has(key)) continue;
      usedPair.add(key);
      const longer = a.labelTokens.length >= b.labelTokens.length ? a : b;
      inconsistencies.push({ key, label: longer.label || longer.labelKey, a, b });
      break;
    }
  }
  const inconsistentValues = new Set();
  for (const inc of inconsistencies) {
    inconsistentValues.add(`${inc.a.kind}|${inc.a.currency}|${inc.a.value}`);
    inconsistentValues.add(`${inc.b.kind}|${inc.b.currency}|${inc.b.value}`);
  }
  for (const inc of inconsistencies) {
    addFinding({
      type: 'inconsistency', severity: R.INCONSISTENCY.severity, key: `inconsistency|${inc.key}`,
      term: inc.label, label: inc.label, a: inc.a.raw, b: inc.b.raw, refA: inc.a.ref, refB: inc.b.ref,
      refs: [inc.a.ref, inc.b.ref], excerpt: inc.b.excerpt, order: inc.a.ref.index,
    });
  }

  // one metric question per segment (uncited, not already questioned as an inconsistency), most prominent first
  const prominence = { currency: 0, percent: 1, multiplier: 2, count: 3 };
  const seenValues = new Set();
  const segFigs = new Map();
  for (const f of figures) {
    const k = `${f.ref.index}|${f.ref.part}`;
    if (!segFigs.has(k)) segFigs.set(k, []);
    segFigs.get(k).push(f);
  }
  for (const list of segFigs.values()) {
    const cand = list.filter((f) => !f.cited).sort((a, b) => prominence[a.kind] - prominence[b.kind]);
    for (const f of cand) {
      const vk = `${f.kind}|${f.currency}|${f.value}`;
      if (inconsistentValues.has(vk)) continue;
      if (seenValues.has(vk)) {
        const ex = byKey.get(`metric|${vk}`);
        if (ex && !ex.refs.some((r) => r.index === f.ref.index && r.part === f.ref.part)) ex.refs.push(f.ref);
        continue;
      }
      seenValues.add(vk);
      addFinding({ type: 'metric', severity: R.METRIC.severity, key: `metric|${vk}`, term: f.raw, value: f.raw, refs: [f.ref], excerpt: f.excerpt, order: f.ref.index });
      break;
    }
  }

  /* ---- 4. assemble questions ---- */
  const make = (o) => ({
    id: fnv(`${o.type}|${o.key || o.id || ''}|${persona}`),
    status: 'new', notes: '', practiced: 0, origin: 'engine',
    ...o,
  });

  const critical = missing.map((p) => make({
    type: 'missing', key: p.id, severity: 'critical', pillar: p.id,
    category: fill(R.MISSING.category[lang], { pillar: p.name[lang] }),
    question: p.question[lang], defense: p.defense[lang],
    why: fill(R.MISSING.why[lang], { pillar: p.name[lang] }),
    refs: [], excerpt: null,
  }));

  const rendered = findings.map((f) => {
    const firstRef = refLabel(f.refs[0], lang);
    let category; let question; let defense;
    if (f.type === 'dense') {
      category = R.DENSE.category[lang];
      question = capFirst(fill(R.DENSE.question[lang], { ref: firstRef, count: f.count }), lang);
      defense = R.DENSE.defense[lang];
    } else if (f.type === 'metric') {
      category = R.METRIC.category[lang];
      question = fill(R.METRIC.question[lang], { ref: firstRef, value: f.value });
      defense = fill(R.METRIC.defense[lang], { value: f.value });
    } else if (f.type === 'inconsistency') {
      category = R.INCONSISTENCY.category[lang];
      question = fill(R.INCONSISTENCY.question[lang], { label: f.label, a: f.a, b: f.b, refA: refLabel(f.refA, lang), refB: refLabel(f.refB, lang) });
      defense = R.INCONSISTENCY.defense[lang];
    } else {
      const det = R.DETECTORS[f.type];
      category = det.category[lang];
      question = capFirst(fill(det.question[lang], { ref: firstRef, term: f.term }), lang);
      defense = det.defense[lang];
    }
    return make({
      type: f.type, key: f.key, severity: f.severity, category, question, defense, term: f.term,
      refs: f.refs, excerpt: f.excerpt, order: f.order,
    });
  });

  // round-robin across sections inside each severity so later slides get questions too
  const bySev = { high: [], medium: [] };
  for (const q of rendered) bySev[q.severity].push(q);
  const interleave = (list) => {
    const perSec = new Map();
    for (const q of list) {
      if (!perSec.has(q.order)) perSec.set(q.order, []);
      perSec.get(q.order).push(q);
    }
    const keys = [...perSec.keys()].sort((a, b) => a - b);
    const out = [];
    let added = true;
    for (let round = 0; added; round++) {
      added = false;
      for (const k of keys) {
        const arr = perSec.get(k);
        if (arr[round]) { out.push(arr[round]); added = true; }
      }
    }
    return out;
  };

  const classics = R.CLASSICS[persona].map((c) => make({
    type: 'classic', key: c.id, severity: 'standard', category: R.CLASSIC_CATEGORY[lang],
    question: c.question[lang], defense: c.defense[lang], refs: [], excerpt: null,
  }));

  const reserveClassics = maxQuestions >= 10 ? Math.min(classics.length, maxQuestions >= 30 ? 3 : 2) : 0;
  const budget = maxQuestions - reserveClassics;
  const ordered = [...critical, ...interleave(bySev.high), ...interleave(bySev.medium)];
  const chosen = ordered.slice(0, budget);
  const classicSlots = maxQuestions - chosen.length;
  const questions = [...chosen, ...classics.slice(0, Math.max(reserveClassics, Math.min(classics.length, classicSlots)))];
  questions.forEach((q, i) => { q.n = i + 1; delete q.order; });

  /* ---- 5. readiness ---- */
  const nPillars = R.PILLARS[persona].length;
  const highCount = rendered.filter((q) => q.severity === 'high').length;
  const medCount = rendered.filter((q) => q.severity === 'medium').length;
  const missingPts = Math.min(50, Math.round((missing.length / nPillars) * 50));
  const highPts = Math.min(28, highCount * 4);
  const medPts = Math.min(12, Math.round(medCount * 1.5));
  const readiness = Math.max(5, Math.min(100, 100 - missingPts - highPts - medPts));

  const totalWords = wordCount(allText);
  return {
    version: 1,
    engine: 'hujjadesk-rules-1',
    createdAt: new Date().toISOString(),
    document: {
      name: String(input.docName || 'Untitled'),
      type: input.docType || '',
      sections: sections.length,
      words: totalWords,
      language: docLang,
      arabicRatio: Math.round(ratio * 100) / 100,
      hiddenSlides: sections.filter((s) => s.hidden).length,
      notesIncluded: includeNotes && sections.some((s) => s.notes && s.notes.trim()),
    },
    persona,
    lang,
    maxQuestions,
    readiness: {
      score: readiness,
      breakdown: [
        { key: 'missing', count: missing.length, of: nPillars, points: missingPts },
        { key: 'high', count: highCount, points: highPts },
        { key: 'medium', count: medCount, points: medPts },
      ],
    },
    coverage,
    counts: {
      critical: critical.length,
      high: highCount,
      medium: medCount,
      candidates: critical.length + rendered.length,
      shown: questions.length,
    },
    figures: figures.slice(0, 500).map((f) => ({
      raw: f.raw, kind: f.kind, value: f.value, currency: f.currency, label: f.label, ref: f.ref, cited: f.cited, excerpt: f.excerpt,
    })),
    inconsistencies: inconsistencies.length,
    questions,
  };
}

module.exports = { analyze, refLabel, excerptAround, PERSONAS: R.PERSONAS, PERSONA_ORDER: R.PERSONA_ORDER };
