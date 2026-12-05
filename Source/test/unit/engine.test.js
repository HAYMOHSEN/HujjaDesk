'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { analyze } = require('../../src/core/engine/engine');
const { normalizeWithMap, normalize, arabicRatio } = require('../../src/core/normalize');
const { extractFigures } = require('../../src/core/engine/figures');
const { PILLARS, PERSONA_ORDER } = require('../../src/core/engine/rules');

const sec = (index, title, body, extra = {}) => ({ index, kind: 'slide', title, body, notes: '', hidden: false, ...extra });
const run = (sections, o = {}) => analyze({ docName: 'x.pptx', sections, persona: 'investor', lang: 'en', maxQuestions: 30, ...o });
const types = (r) => r.questions.map((q) => q.type);

test('normalisation folds Arabic variants, digits and diacritics, and maps back to the original', () => {
  const src = 'الإيرادات زادت بنسبة ٤٥٪ — مُتوقَّعة';
  const { norm, map } = normalizeWithMap(src);
  assert.ok(norm.includes('الايرادات'));
  assert.ok(norm.includes('45%'));
  assert.ok(norm.includes('متوقعه'));
  const i = norm.indexOf('متوقعه');
  assert.equal(src.slice(map[i], map[i + 5] + 1), 'مُتوقَّعة');
  assert.equal(normalize('ﻻ'), 'لا'); // presentation form ligature
  assert.ok(arabicRatio('مرحبا hello') > 0.4);
});

test('every persona has pillars and the engine runs for each', () => {
  for (const p of PERSONA_ORDER) {
    assert.ok(PILLARS[p].length >= 5, p);
    const r = run([sec(1, 'Hello', 'A simple text')], { persona: p });
    assert.equal(r.persona, p);
    assert.equal(r.coverage.length, PILLARS[p].length);
    assert.ok(r.questions.some((q) => q.type === 'classic'));
  }
});

test('unknown persona falls back to academic; empty input does not crash', () => {
  const r = analyze({ docName: 'a', sections: [], persona: 'nope' });
  assert.equal(r.persona, 'academic');
  assert.equal(r.readiness.score >= 5, true);
});

test('missing pillars become critical questions; covered pillars record where', () => {
  const r = run([sec(1, 'Market', 'TAM is large. Our competitors are slow.'), sec(2, 'Team', 'Founders with 10 years experience')]);
  const missing = r.questions.filter((q) => q.type === 'missing').map((q) => q.pillar);
  assert.ok(missing.includes('ask'));
  assert.ok(!missing.includes('competition'));
  const comp = r.coverage.find((c) => c.id === 'competition');
  assert.equal(comp.covered, true);
  assert.equal(comp.where[0].ref.index, 1);
  assert.equal(r.questions[0].severity, 'critical');
});

test('regression: Arabic terms written with ta marbuta now match (client proof pillar)', () => {
  const r = analyze({ docName: 'x', persona: 'client', lang: 'ar', sections: [sec(1, 'خبرتنا', 'نعرض دراسة حالة لعميل في قطاع الطاقة وسابقة أعمال واضحة')] });
  assert.equal(r.coverage.find((c) => c.id === 'proof').covered, true);
});

test('superlatives are flagged, negated ones are not', () => {
  assert.ok(types(run([sec(1, 'A', 'This is the best solution on the market')])).includes('superlative'));
  assert.ok(!types(run([sec(1, 'A', 'It is not the best on every metric')])).includes('superlative'));
  assert.ok(types(run([sec(1, 'أ', 'نظامنا هو الأفضل وبدون منافس')], { lang: 'ar' })).includes('superlative'));
});

test('vague intensifiers are flagged only without a number, never for "statistically significant"', () => {
  assert.ok(types(run([sec(1, 'A', 'Costs drop significantly')])).includes('intensifier'));
  assert.ok(!types(run([sec(1, 'A', 'Costs drop significantly, by 23%')])).includes('intensifier'));
  assert.ok(!types(run([sec(1, 'A', 'The effect was statistically significantly different')])).includes('intensifier'));
});

test('comparisons need a baseline; evidence needs a citation', () => {
  assert.ok(types(run([sec(1, 'A', 'Our method is faster')])).includes('comparative'));
  assert.ok(!types(run([sec(1, 'A', 'Our method is faster than the current process')])).includes('comparative'));
  assert.ok(types(run([sec(1, 'A', 'Studies show users prefer it')])).includes('evidence'));
  assert.ok(!types(run([sec(1, 'A', 'Studies show users prefer it [3]')])).includes('evidence'));
  assert.ok(!types(run([sec(1, 'A', 'Studies show users prefer it (Smith et al., 2021)')])).includes('evidence'));
  assert.ok(!types(run([sec(1, 'أ', 'تشير الدراسات إلى ذلك. المصدر: تقرير الوزارة')], { lang: 'ar' })).includes('evidence'));
});

test('assumptions, vague timing and hedges are detected in English and Arabic', () => {
  const t1 = types(run([sec(1, 'A', 'We assume prices stay flat. Launch soon. We believe it works.')]));
  for (const k of ['assumption', 'timeline', 'hedge']) assert.ok(t1.includes(k), k);
  const t2 = types(run([sec(1, 'أ', 'نفترض ثبات الأسعار. الإطلاق قريباً. نعتقد أنه سينجح.')], { lang: 'ar' }));
  for (const k of ['assumption', 'timeline', 'hedge']) assert.ok(t2.includes(k), k);
});

test('the same wording on several slides becomes one question with all references', () => {
  const r = run([sec(1, 'A', 'The best team'), sec(2, 'B', 'x'), sec(3, 'C', 'Simply the best product')]);
  const q = r.questions.filter((x) => x.type === 'superlative');
  assert.equal(q.length, 1);
  assert.deepEqual(q[0].refs.map((x) => x.index), [1, 3]);
});

test('figures: percentages, money, Arabic digits, multipliers; years and slide numbers ignored', () => {
  const src = 'Revenue $2.5M in 2025, 3x faster, 45% margin, see slide 12, room 3 x 4 m, 1,200 users, نمو ٢٠٪ و ٣ مليون دينار';
  const { norm, map } = normalizeWithMap(src);
  const f = extractFigures(norm, map, src);
  const raws = f.map((x) => `${x.raw}|${x.kind}`);
  assert.ok(raws.includes('$2.5M|currency'));
  assert.ok(raws.includes('3x|multiplier'));
  assert.ok(raws.includes('45%|percent'));
  assert.ok(raws.includes('1,200|count'));
  assert.ok(raws.includes('٢٠٪|percent'));
  assert.ok(raws.some((r) => r.startsWith('٣ مليون دينار|currency')));
  assert.ok(!raws.some((r) => r.startsWith('2025')));
  assert.ok(!raws.some((r) => r.startsWith('12')));
  const money = f.find((x) => x.raw === '$2.5M');
  assert.equal(money.value, 2500000);
  assert.equal(money.currency, 'USD');
});

test('inconsistent figures with the same label are flagged', () => {
  const r = run([sec(1, 'Market', 'Market size: $2.5B'), sec(2, 'Recap', 'Market size: $3B')]);
  const q = r.questions.find((x) => x.type === 'inconsistency');
  assert.ok(q, 'inconsistency question');
  assert.ok(q.question.includes('$2.5B') && q.question.includes('$3B'));
  assert.equal(r.inconsistencies, 1);
  const same = run([sec(1, 'Market', 'Market size: $3B'), sec(2, 'Recap', 'Market size: $3B')]);
  assert.equal(same.inconsistencies, 0);
});

test('uncited figures get one metric question per section; cited sections do not', () => {
  const r = run([sec(1, 'A', 'Growth 40% and margin 20%'), sec(2, 'B', 'Growth 35%. Source: national statistics office')]);
  const m = r.questions.filter((q) => q.type === 'metric');
  assert.equal(m.length, 1);
  assert.equal(m[0].refs[0].index, 1);
});

test('dense slides are flagged; hidden slides and documents are not', () => {
  const long = Array(120).fill('word').join(' ');
  assert.ok(types(run([sec(1, 'A', long)])).includes('dense'));
  assert.ok(!types(run([sec(1, 'A', long, { hidden: true })])).includes('dense'));
  assert.ok(!types(run([{ ...sec(1, 'A', long), kind: 'page' }])).includes('dense'));
});

test('speaker notes are analysed only when included', () => {
  const s = [sec(1, 'A', 'Plain text', { notes: 'Studies show it works' })];
  const withNotes = run(s, { includeNotes: true }).questions.find((q) => q.type === 'evidence');
  assert.ok(withNotes);
  assert.equal(withNotes.refs[0].part, 'notes');
  assert.ok(!run(s, { includeNotes: false }).questions.some((q) => q.type === 'evidence'));
});

test('question cap, classic reservation and round-robin across slides', () => {
  const sections = [];
  const claims = ['the best', 'unprecedented', 'guaranteed', 'revolutionary', 'world-class', 'unmatched', 'flawless', 'groundbreaking'];
  for (let i = 1; i <= 15; i++) sections.push(sec(i, `S${i}`, `It is ${claims[i % claims.length]}. Margin ${10 + i}% this year.`));
  const r = run(sections, { maxQuestions: 20 });
  assert.equal(r.questions.length, 20);
  assert.equal(r.questions.filter((q) => q.type === 'classic').length, 2);
  // identical wording is merged: 8 distinct claims, each listing every slide it appears on
  const sup = r.questions.filter((q) => q.type === 'superlative');
  assert.equal(sup.length, 8);
  assert.ok(sup.some((q) => q.refs.length > 1));
  const metricRefs = r.questions.filter((q) => q.type === 'metric').map((q) => q.refs[0].index);
  assert.ok(metricRefs.length > 0);
  assert.deepEqual(r.questions.map((q) => q.n), r.questions.map((_, i) => i + 1));
  assert.equal(run(sections, { maxQuestions: 999 }).maxQuestions, 60);
});

test('readiness is bounded and a well-prepared deck scores higher than a weak one', () => {
  const weak = run([sec(1, 'Pitch', 'The best, guaranteed, revolutionary. Significantly better. We expect huge growth soon.')]);
  const strong = run([
    sec(1, 'Problem', 'Small clinics lose 12% of revenue to no-shows; our target customer is the clinic manager.'),
    sec(2, 'Market', 'Market size: bottom-up 4,000 clinics × $1,200 = $4.8M SAM (source: ministry registry 2025).'),
    sec(3, 'Business model', 'Subscription pricing, CAC $300, LTV $2,400, margin 70%, break-even in month 18.'),
    sec(4, 'Competition', 'Competitors: paper diaries and two regional tools; our moat is the integration with local insurers.'),
    sec(5, 'Traction', 'Traction: 14 paying clinics after a 3-month pilot.'),
    sec(6, 'Team', 'Founders: a clinic operator and a product engineer.'),
    sec(7, 'The ask', 'We are raising $600K seed for 18 months of runway; use of funds: product 50%, sales 35%, operations 15%.'),
    sec(8, 'Risks', 'Risk: insurer integration delays. Mitigation: manual import fallback.'),
  ]);
  for (const r of [weak, strong]) assert.ok(r.readiness.score >= 5 && r.readiness.score <= 100);
  assert.ok(strong.readiness.score > weak.readiness.score + 30, `${strong.readiness.score} vs ${weak.readiness.score}`);
  assert.equal(strong.coverage.every((c) => c.covered), true);
});

test('question language: auto follows the document, explicit choice wins', () => {
  const ar = [sec(1, 'المقدمة', 'نظامنا هو الأفضل في السوق ونفترض نمواً كبيراً')];
  assert.equal(analyze({ docName: 'a', sections: ar, persona: 'academic', lang: 'auto' }).lang, 'ar');
  assert.equal(analyze({ docName: 'a', sections: ar, persona: 'academic', lang: 'en' }).lang, 'en');
  const r = analyze({ docName: 'a', sections: ar, persona: 'academic', lang: 'auto' });
  assert.match(r.questions.find((q) => q.type === 'superlative').question, /الشريحة 1/);
});

test('question ids are stable between runs and unique within a report', () => {
  const s = [sec(1, 'A', 'The best. We assume X. Market size: $2B'), sec(2, 'B', 'Market size: $3B')];
  const a = run(s); const b = run(s);
  assert.deepEqual(a.questions.map((q) => q.id), b.questions.map((q) => q.id));
  assert.equal(new Set(a.questions.map((q) => q.id)).size, a.questions.length);
});

test('excerpts highlight exactly the trigger in the original text', () => {
  const r = run([sec(1, 'العنوان', 'نظامُنا هو الأفضلُ في السوق.')], { lang: 'ar' });
  const q = r.questions.find((x) => x.type === 'superlative');
  assert.equal(q.excerpt.text.slice(q.excerpt.start, q.excerpt.end).startsWith('الأفضل'), true);
});

test('performance: a 1.5 MB document is analysed quickly and pathological input does not hang', () => {
  const para = 'The best platform will reach $3M soon. We believe costs drop significantly. نفترض أن الإيرادات ستصل إلى ٢ مليون دينار قريباً. ';
  const sections = [];
  for (let i = 1; i <= 300; i++) sections.push(sec(i, `Slide ${i}`, para.repeat(40)));
  const t0 = Date.now();
  const r = run(sections, { maxQuestions: 50 });
  assert.ok(Date.now() - t0 < 15000, `took ${Date.now() - t0} ms`);
  assert.equal(r.questions.length, 50);
  const t1 = Date.now();
  run([sec(1, 'x', '1'.repeat(200000) + 'a'.repeat(200000) + 'ب'.repeat(200000) + ' %'.repeat(50000))]);
  assert.ok(Date.now() - t1 < 5000, `pathological took ${Date.now() - t1} ms`);
});

test('precision: "forecast" as a noun is not an assumption; "we expect" is', () => {
  assert.ok(!types(run([sec(1, 'Future work', 'Forecast uncertainty and stochastic control')])).includes('assumption'));
  assert.ok(!types(run([sec(1, 'العمل المستقبلي', 'معالجة عدم اليقين في التوقعات')], { lang: 'ar' })).includes('assumption'));
  assert.ok(types(run([sec(1, 'Plan', 'We expect 40% growth')])).includes('assumption'));
});

test('precision: a short label matches its longer form; figures in a mismatch get no separate metric question', () => {
  const r = run([sec(1, 'Market', 'TAM: $4.2B across the region'), sec(2, 'Why we win', 'Market size: TAM $5B per our update')]);
  const inc = r.questions.find((q) => q.type === 'inconsistency');
  assert.ok(inc && inc.question.includes('$4.2B') && inc.question.includes('$5B'));
  assert.ok(!r.questions.some((q) => q.type === 'metric' && /\$4\.2B|\$5B/.test(q.question)));
  // different qualifiers are different measures
  const r2 = run([sec(1, 'A', 'Annual operating cost: 21,400 JOD'), sec(2, 'B', 'Monthly operating cost: 1,900 JOD')]);
  assert.equal(r2.inconsistencies, 0);
});
