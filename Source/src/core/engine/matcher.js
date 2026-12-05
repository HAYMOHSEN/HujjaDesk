'use strict';
/** Compiles bilingual term lists into regular expressions that run on normalised text. */
const { normalize } = require('../normalize');

const AR_CHARS = /[؀-ۿ]/;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function termPattern(term) {
  let t = normalize(term).trim();
  const wildcard = t.endsWith('*');
  if (wildcard) t = t.slice(0, -1);
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const body = words.map(esc).join('\\s+');

  if (!AR_CHARS.test(t)) {
    return `(?<![\\p{L}\\p{N}])${body}${wildcard ? '[\\p{L}]*' : ''}(?![\\p{L}\\p{N}])`;
  }

  // Arabic: tolerate proclitics (و ف ب ك ل) and the definite article, and short suffixes.
  const first = words[0];
  const rest = words.slice(1).map(esc);
  let head;
  if (first.startsWith('ال') && first.length > 3) {
    head = `(?:[وف])?(?:[بك])?(?:ال|لل)${esc(first.slice(2))}`;
  } else {
    head = `(?:[وف])?(?:[بكل])?(?:ال|ل)?${esc(first)}`;
  }
  const lastWord = words[words.length - 1].replace(/[^\p{L}]/gu, '');
  const suffix = /\p{L}$/u.test(words[words.length - 1])
    ? (lastWord.length <= 3 ? '(?:ه|ها|هم|هن|نا|ي|ك|كم)?' : '[\\p{L}]{0,4}')
    : '';
  const tail = rest.length ? `\\s+${rest.join('\\s+')}` : '';
  return `(?<![\\p{L}\\p{N}])${head}${tail}${suffix}(?![\\p{L}\\p{N}])`;
}

/**
 * @param {string[]} terms
 * @returns {RegExp|null} global unicode regex
 */
function compileTerms(terms) {
  const parts = [...new Set(terms)]
    .sort((a, b) => b.length - a.length)
    .map(termPattern)
    .filter(Boolean);
  if (!parts.length) return null;
  return new RegExp(parts.join('|'), 'gu');
}

const cache = new WeakMap();
function compiled(terms) {
  let re = cache.get(terms);
  if (!re) {
    re = compileTerms(terms);
    cache.set(terms, re);
  }
  return re;
}

/** All matches of a term list in normalised text: [{start, end, text}] */
function findAll(terms, norm) {
  const re = compiled(terms);
  if (!re) return [];
  re.lastIndex = 0;
  const out = [];
  let m;
  let guard = 0;
  while ((m = re.exec(norm)) !== null) {
    if (m[0].length === 0) { re.lastIndex++; continue; }
    out.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
    if (++guard > 5000) break;
  }
  return out;
}

function hasAny(terms, norm) {
  const re = compiled(terms);
  if (!re) return false;
  re.lastIndex = 0;
  return re.test(norm);
}

module.exports = { compileTerms, findAll, hasAny, termPattern };
