'use strict';
/**
 * Extracts figures (percentages, money, multipliers, large counts) from normalised text,
 * with their position in the original text and a short label for consistency checks.
 */

const CUR_PRE = '(?:us\\$|\\$|€|£|usd|eur|gbp|jod|sar|aed|egp|kwd|qar)';
const CUR_POST = '(?:usd|eur|gbp|jod|sar|aed|egp|kwd|qar|dollars?|euros?|dinars?|riyals?|dirhams?|دينار|دنانير|دولار|دولارات|ريال|ريالات|درهم|دراهم|جنيه|جنيهات|يورو)';
const SUFFIX = '(?:%|percent|per cent|بالمئه|بالمائه|في المئه|في المائه|×|x|times|اضعاف|مرات|trillion|billions?|millions?|thousands?|bn|mn|k|m|b|ملايين|مليون|مليارات|مليار|الاف|الف|ترليون|تريليون)';
const NUM = '(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?';

const FIGURE_RE = new RegExp(
  `(?<![\\p{L}\\p{N}.,])(?:(?<cur1>${CUR_PRE})\\s?)?(?<num>${NUM})(?:\\s?(?<suf>${SUFFIX}))?(?:\\s?(?<cur2>${CUR_POST}))?(?![\\p{L}\\p{N}])`,
  'gu',
);

const MAG = {
  k: 1e3, thousand: 1e3, thousands: 1e3, 'الف': 1e3, 'الاف': 1e3,
  m: 1e6, mn: 1e6, million: 1e6, millions: 1e6, 'مليون': 1e6, 'ملايين': 1e6,
  b: 1e9, bn: 1e9, billion: 1e9, billions: 1e9, 'مليار': 1e9, 'مليارات': 1e9,
  trillion: 1e12, 'ترليون': 1e12, 'تريليون': 1e12,
};
const PERCENT = new Set(['%', 'percent', 'per cent', 'بالمئه', 'بالمائه', 'في المئه', 'في المائه']);
const MULT = new Set(['×', 'x', 'times', 'اضعاف', 'مرات']);
const AMBIGUOUS_MAG = new Set(['k', 'm', 'b']); // only magnitudes when money is present

function currencyCode(s) {
  if (!s) return '';
  const c = s.toLowerCase();
  if (c === '$' || c === 'us$' || c === 'usd' || c.startsWith('dollar') || c.startsWith('دولار')) return 'USD';
  if (c === '€' || c === 'eur' || c.startsWith('euro') || c === 'يورو') return 'EUR';
  if (c === '£' || c === 'gbp') return 'GBP';
  if (c === 'jod') return 'JOD';
  if (c === 'sar') return 'SAR';
  if (c === 'aed') return 'AED';
  if (c === 'egp') return 'EGP';
  if (c === 'kwd') return 'KWD';
  if (c === 'qar') return 'QAR';
  if (c.startsWith('dinar') || c === 'دينار' || c === 'دنانير') return 'DINAR';
  if (c.startsWith('riyal') || c.startsWith('ريال')) return 'RIYAL';
  if (c.startsWith('dirham') || c === 'درهم' || c === 'دراهم') return 'DIRHAM';
  if (c === 'جنيه' || c === 'جنيهات') return 'POUND';
  return c.toUpperCase();
}

const REF_WORDS = /(?:slide|slides|page|pages|figure|fig|table|chapter|section|step|phase|q|version|v|no|#|شريحه|الشريحه|صفحه|الصفحه|شكل|الشكل|جدول|الجدول|الفصل|فصل|القسم|المرحله|رقم)\s*$/u;

const STOP = new Set([
  'by', 'to', 'of', 'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'at', 'in', 'on', 'for', 'with', 'about', 'around', 'approximately', 'approx',
  'nearly', 'almost', 'over', 'under', 'up', 'from', 'and', 'or', 'reach', 'reaches', 'reached', 'reaching', 'will', 'would', 'than', 'our', 'we', 'its', 'their',
  'this', 'that', 'these', 'those', 'total', 'only', 'just', 'more', 'less', 'least', 'at least', 'per', 'into', 'down', 'by', 'which', 'it', 'has', 'have', 'had',
  'الي', 'من', 'في', 'علي', 'عن', 'بنسبه', 'حوالي', 'نحو', 'تقريبا', 'ما', 'يصل', 'تصل', 'يبلغ', 'تبلغ', 'بلغ', 'بلغت', 'وصل', 'وصلت', 'قدره', 'قدرها',
  'بقيمه', 'هو', 'هي', 'و', 'او', 'اكثر', 'اقل', 'مع', 'بين', 'الي', 'لتصل', 'ليصل', 'سيصل', 'ستصل', 'الى', 'ان', 'انه', 'كان', 'كانت', 'هذا', 'هذه', 'التي', 'الذي',
  'بمقدار', 'مقدار', 'قيمه', 'بحوالي', 'بنحو', 'اجمالي',
]);

function labelTokens(normBefore) {
  const toks = normBefore.match(/[\p{L}]+/gu) || [];
  const out = [];
  for (let i = toks.length - 1; i >= 0 && out.length < 3; i--) {
    let t = toks[i];
    if (STOP.has(t)) { if (out.length) break; continue; }
    t = t.replace(/^(?:وال|بال|فال|كال|لل|ال)(?=\p{L}{3,})/u, '');
    out.unshift(t);
  }
  return out;
}

/**
 * @param {string} norm normalised text
 * @param {number[]} map index map into original
 * @param {string} original
 * @returns {Array<{raw:string,kind:string,value:number,currency:string,start:number,end:number,origStart:number,origEnd:number,label:string,labelKey:string}>}
 */
function extractFigures(norm, map, original) {
  const out = [];
  FIGURE_RE.lastIndex = 0;
  let m;
  let guard = 0;
  while ((m = FIGURE_RE.exec(norm)) !== null) {
    if (++guard > 3000) break;
    if (m[0].length === 0) { FIGURE_RE.lastIndex++; continue; }
    const g = m.groups;
    const numStr = g.num.replace(/,/g, '');
    if (numStr.replace('.', '').length > 13) continue; // ids, phone numbers
    let value = Number(numStr);
    if (!Number.isFinite(value)) continue;
    const cur = currencyCode(g.cur1 || g.cur2 || '');
    let suf = (g.suf || '').trim();
    let kind = 'count';

    if (suf && PERCENT.has(suf)) kind = 'percent';
    else if (suf && MULT.has(suf)) {
      // "3 x 4" is a dimension, not a multiplier
      const after = norm.slice(m.index + m[0].length, m.index + m[0].length + 3);
      if (/^\s?\d/.test(after) || (suf === 'x' && /\s/.test(m[0]))) continue;
      kind = 'multiplier';
    } else if (suf && MAG[suf] !== undefined) {
      if (AMBIGUOUS_MAG.has(suf) && !cur) suf = '';
      else value *= MAG[suf];
    } else if (suf) suf = '';

    if (cur && kind !== 'percent' && kind !== 'multiplier') kind = 'currency';

    if (kind === 'count') {
      const hasSep = /,/.test(g.num);
      const intPart = numStr.split('.')[0];
      const isYear = !hasSep && /^(19|20)\d{2}$/.test(intPart) && !suf;
      if (isYear) continue;
      if (!suf && value < 1000) continue;
      const before = norm.slice(Math.max(0, m.index - 12), m.index);
      if (REF_WORDS.test(before)) continue;
    }

    // trim trailing whitespace in the match
    const raw0 = m[0];
    const start = m.index;
    const end = m.index + raw0.replace(/\s+$/u, '').length;
    const origStart = map[start];
    const origEnd = (map[end - 1] ?? map[start]) + 1;
    const raw = original.slice(origStart, origEnd).trim();

    // label = up to two meaningful words before the number in the same sentence
    let sStart = start;
    while (sStart > 0 && !/[.!?;\n\d%]/.test(norm[sStart - 1]) && start - sStart < 80) sStart--;
    const tokens = labelTokens(norm.slice(sStart, start));
    const labelKey = tokens.length && tokens.some((t) => t.length >= 3) ? tokens.join(' ') : '';
    let label = '';
    if (labelKey) {
      // recover the original wording of the label
      const before = norm.slice(sStart, start);
      const lastTok = tokens[tokens.length - 1];
      const idx = before.lastIndexOf(lastTok);
      const firstTok = tokens[0];
      const idx0 = before.lastIndexOf(firstTok, idx);
      if (idx0 >= 0 && idx >= 0) {
        const a = map[sStart + idx0];
        const b = map[sStart + idx + lastTok.length - 1] + 1;
        // extend left to include a stripped article
        let a2 = a;
        while (a2 > 0 && /\p{L}/u.test(original[a2 - 1])) a2--;
        label = original.slice(a2, b).trim();
      }
    }

    out.push({ raw, kind, value, currency: cur, start, end, origStart, origEnd, label, labelKey, labelTokens: labelKey ? tokens : [] });
  }
  return out;
}

function formatValue(f) {
  return f.raw;
}

module.exports = { extractFigures, formatValue, currencyCode };
