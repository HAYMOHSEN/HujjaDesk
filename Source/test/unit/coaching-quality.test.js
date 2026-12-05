'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { analyze } = require('../../src/core/engine/engine');

// Expected decisions for two local-context rules, paired with affirmative controls.
const cases = [
  ['en', 'budget', false, 'No budget has been allocated.'],
  ['en', 'budget', false, 'Budget: TBD.'],
  ['en', 'budget', true, 'Budget: $400 for supplies.'],
  ['en', 'budget', true, 'No budget existed in January. Our budget now covers three trips.'],
  ['ar', 'budget', false, 'لم نحدد الميزانية.'],
  ['ar', 'budget', false, 'الميزانية غير محددة.'],
  ['ar', 'budget', true, 'الميزانية تغطي ثلاث رحلات.'],
  ['ar', 'budget', true, 'لا توجد ميزانية سابقة. الميزانية الحالية تغطي السفر.'],
  ['en', 'warning', true, 'Studies show better retention. Attrition fell [2].'],
  ['en', 'warning', true, 'Attrition fell [2]. Studies show better retention.'],
  ['en', 'warning', false, 'Studies show better retention [2].'],
  ['en', 'warning', false, 'Studies show better retention. Source: Smith survey.'],
  ['ar', 'warning', true, 'تشير الدراسات إلى تحسن النتائج. انخفضت النفقات [٢].'],
  ['ar', 'warning', true, 'انخفضت النفقات [٢]. تشير الدراسات إلى تحسن النتائج.'],
  ['ar', 'warning', false, 'تشير الدراسات إلى تحسن النتائج [٢].'],
  ['ar', 'warning', false, 'تشير الدراسات إلى تحسن النتائج. المصدر: تقرير الوزارة.'],
  ['en', 'figure', false, 'Margin was 18%. Revenue rose [4].'],
  ['en', 'figure', true, 'Margin was 18% [4].'],
  ['ar', 'figure', false, 'ارتفع الدخل [٤]. بلغت النسبة ١٨٪.'],
  ['ar', 'figure', true, 'بلغت النسبة ١٨٪ [٤].'],
];

for (const [lang, kind, expected, body] of cases) {
  test(`${lang} ${kind} | ${body}`, () => {
    const result = analyze({ persona: 'grant', lang, maxQuestions: 60,
      sections: [{ index: 1, kind: 'section', body }] });
    const verdict = {
      budget: () => result.coverage.find(p => p.id === 'budget').covered,
      warning: () => result.questions.some(q => q.type === 'evidence'),
      figure: () => result.figures.find(f => f.value === 18).cited,
    };
    assert.equal(verdict[kind](), expected);
  });
}
