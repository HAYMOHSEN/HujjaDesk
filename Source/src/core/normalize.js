'use strict';
/**
 * Text normalisation for matching Arabic and English content.
 *
 * normalizeWithMap() returns the normalised string plus an index map so that a
 * match found in the normalised text can be mapped back to the exact span of
 * the original text (used to highlight excerpts without altering what the
 * user wrote).
 */

const AR_DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/; // harakat, Quranic marks, tatweel
const ZERO_WIDTH = /[​-‏‪-‮⁦-⁩﻿­]/;

const CHAR_MAP = new Map([
  ['أ', 'ا'], ['إ', 'ا'], ['آ', 'ا'], ['ٱ', 'ا'],
  ['ة', 'ه'], ['ى', 'ي'], ['ؤ', 'و'], ['ئ', 'ي'],
  ['ک', 'ك'], ['ی', 'ي'],
  ['٪', '%'], ['﹪', '%'], ['％', '%'],
  ['٫', '.'], ['٬', ','], ['،', ','], ['؛', ';'], ['؟', '?'],
  ['’', "'"], ['‘', "'"], ['“', '"'], ['”', '"'],
  ['–', '-'], ['—', '-'], [' ', ' '], [' ', ' '], [' ', ' '],
]);

function mapDigit(ch) {
  const c = ch.charCodeAt(0);
  if (c >= 0x0660 && c <= 0x0669) return String.fromCharCode(48 + c - 0x0660); // Arabic-Indic
  if (c >= 0x06F0 && c <= 0x06F9) return String.fromCharCode(48 + c - 0x06F0); // Extended (Persian/Urdu)
  return null;
}

/**
 * @param {string} input
 * @returns {{norm: string, map: number[]}} map[i] = index in input of norm[i]
 */
function normalizeWithMap(input) {
  const text = typeof input === 'string' ? input : '';
  let norm = '';
  const map = [];
  for (let i = 0; i < text.length; i++) {
    let ch = text[i];
    // keep surrogate pairs together
    const code = text.charCodeAt(i);
    if (code >= 0xD800 && code <= 0xDBFF && i + 1 < text.length) {
      ch = text.slice(i, i + 2);
    }
    const start = i;
    if (ch.length === 2) i++;

    if (AR_DIACRITICS.test(ch) || ZERO_WIDTH.test(ch)) continue;
    const d = mapDigit(ch);
    let out;
    if (d !== null) out = d;
    else if (CHAR_MAP.has(ch)) out = CHAR_MAP.get(ch);
    else {
      // NFKC folds Arabic presentation forms (common in PDF text) and full-width Latin
      out = ch.normalize('NFKC');
      // NFKC can re-introduce characters that need mapping (e.g. presentation-form alef with hamza)
      let o2 = '';
      for (const c of out) {
        if (AR_DIACRITICS.test(c) || ZERO_WIDTH.test(c)) continue;
        const dd = mapDigit(c);
        o2 += dd !== null ? dd : (CHAR_MAP.get(c) || c);
      }
      out = o2;
    }
    out = out.toLowerCase();
    for (let k = 0; k < out.length; k++) {
      norm += out[k];
      map.push(start);
    }
  }
  return { norm, map };
}

function normalize(input) {
  return normalizeWithMap(input).norm;
}

/** Fold Arabic presentation forms and stray controls for display (keeps letters as written). */
function cleanForDisplay(input) {
  if (typeof input !== 'string') return '';
  let s = input.replace(/[ﭐ-﷿ﹰ-﻿]/g, (c) => c.normalize('NFKC'));
  s = s.replace(/[​‌‍⁠﻿]/g, (c) => (c === '‌' || c === '‍' ? c : ''));
  s = s.replace(/\r\n?/g, '\n').replace(/[\t\f\v]+/g, ' ').replace(/[  ]{2,}/g, ' ');
  s = s.replace(/\n{3,}/g, '\n\n');
  // eslint-disable-next-line no-control-regex
  s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  return s.trim();
}

/** Share of letters that are Arabic script (0..1). */
function arabicRatio(text) {
  if (!text) return 0;
  let ar = 0;
  let lat = 0;
  const sample = text.length > 200000 ? text.slice(0, 200000) : text;
  for (const ch of sample) {
    const c = ch.codePointAt(0);
    if ((c >= 0x0600 && c <= 0x06FF) || (c >= 0x0750 && c <= 0x077F) || (c >= 0xFB50 && c <= 0xFEFF)) ar++;
    else if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) lat++;
  }
  const total = ar + lat;
  return total === 0 ? 0 : ar / total;
}

function wordCount(text) {
  if (!text) return 0;
  const m = text.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu);
  return m ? m.length : 0;
}

module.exports = { normalizeWithMap, normalize, cleanForDisplay, arabicRatio, wordCount };
