'use strict';
/** PDF text extraction with pdf.js (no script evaluation, no fonts, no network). */
const { HujjaError } = require('./errors');
const { cleanForDisplay } = require('../normalize');

const MAX_PAGES = 1500;
const MAX_PAGE_CHARS = 200000;

/**
 * pdf.js expects a few browser geometry classes when it loads in Node. HujjaDesk only extracts
 * text (it never renders pages), so minimal stand-ins are enough and avoid shipping a native
 * canvas module.
 */
function installGeometryStubs() {
  if (typeof globalThis.DOMMatrix === 'undefined') {
    class DOMMatrixStub {
      constructor(init) {
        const v = Array.isArray(init) && init.length === 6 ? init : [1, 0, 0, 1, 0, 0];
        [this.a, this.b, this.c, this.d, this.e, this.f] = v;
        this.m11 = this.a; this.m12 = this.b; this.m21 = this.c; this.m22 = this.d; this.m41 = this.e; this.m42 = this.f;
        this.is2D = true; this.isIdentity = v.join() === '1,0,0,1,0,0';
      }
      multiplySelf() { return this; }
      preMultiplySelf() { return this; }
      multiply() { return new DOMMatrixStub([this.a, this.b, this.c, this.d, this.e, this.f]); }
      translate() { return this.multiply(); }
      translateSelf() { return this; }
      scale() { return this.multiply(); }
      scaleSelf() { return this; }
      invertSelf() { return this; }
      inverse() { return this.multiply(); }
      transformPoint(p) { return { x: (p && p.x) || 0, y: (p && p.y) || 0, z: 0, w: 1 }; }
    }
    globalThis.DOMMatrix = DOMMatrixStub;
  }
  if (typeof globalThis.ImageData === 'undefined') {
    globalThis.ImageData = class ImageDataStub { constructor(w = 1, h = 1) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(0); } };
  }
  if (typeof globalThis.Path2D === 'undefined') {
    globalThis.Path2D = class Path2DStub { addPath() {} moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} rect() {} closePath() {} };
  }
}

let pdfjsPromise = null;
function loadPdfjs() {
  if (!pdfjsPromise) {
    installGeometryStubs();
    pdfjsPromise = (async () => {
      // Run pdf.js's parser in this (already isolated) process: no web worker, no worker URL.
      // Needed because inside an Electron utility process pdf.js does not detect Node.
      const worker = await import('pdfjs-dist/legacy/build/pdf.worker.mjs');
      globalThis.pdfjsWorker = worker;
      return import('pdfjs-dist/legacy/build/pdf.mjs');
    })();
  }
  return pdfjsPromise;
}

// Common Arabic words written backwards: a sign that the PDF stores text in visual order.
const REVERSED = /(?:^|\s)(?:يف|نم|ىلع|يلع|ىلإ|يلا|ىلا|نأ|نا|يتلا|يذلا|اذه|هذه|عم|نع|وه|يه)(?=\s|$)/gu;
const FORWARD = /(?:^|\s)(?:في|من|على|إلى|الى|أن|ان|التي|الذي|هذا|هذه|مع|عن|هو|هي)(?=\s|$)/gu;

function countMatches(re, s) {
  re.lastIndex = 0;
  let n = 0;
  while (re.exec(s) !== null) n++;
  return n;
}

/** Reverse visual-order Arabic lines back to logical order, keeping Latin/digit runs readable. */
function fixVisualOrder(text) {
  const folded = text.replace(/[ﭐ-﷿ﹰ-﻿]/g, (c) => c.normalize('NFKC'));
  const rev = countMatches(REVERSED, folded);
  const fwd = countMatches(FORWARD, folded);
  if (rev < 3 || rev <= fwd * 1.5) return folded;
  return folded.split('\n').map((line) => {
    if (!/[؀-ۿ]/.test(line)) return line;
    const r = [...line].reverse().join('');
    return r.replace(/[A-Za-z0-9][A-Za-z0-9.,%$€£:/+\-_ ]*[A-Za-z0-9%]|[A-Za-z0-9]/g, (run) => [...run].reverse().join(''))
      .replace(/[()[\]{}]/g, (c) => ({ '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{' }[c]));
  }).join('\n');
}


const AR_LETTER = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const LAT_LETTER = /[A-Za-z]/g;
const isLtrItem = (str) => !/[\u0600-\u06FF\uFB50-\uFEFF]/.test(str) && /[A-Za-z0-9]/.test(str);

/**
 * Rebuilds reading-order lines from positioned text items. Handles PDFs that draw
 * Arabic glyph by glyph in visual (left-to-right) order, inserts spaces from gaps.
 */
function buildLines(items) {
  const its = [];
  let chars = 0;
  for (const it of items) {
    if (typeof it.str !== 'string' || !it.transform) continue;
    if (!it.str.length) continue;
    const h = Math.abs(it.height || it.transform[3] || it.transform[0] || 10) || 10;
    its.push({ str: it.str, x: it.transform[4], y: it.transform[5], w: Math.abs(it.width || 0), h });
    chars += it.str.length;
    if (chars > MAX_PAGE_CHARS) break;
  }
  // group by baseline
  its.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = [];
  for (const it of its) {
    const line = lines[lines.length - 1];
    if (line && Math.abs(line.y - it.y) <= Math.max(2, Math.min(line.h, it.h) * 0.5)) {
      line.items.push(it);
      line.h = Math.max(line.h, it.h);
    } else {
      lines.push({ y: it.y, h: it.h, items: [it] });
    }
  }
  const out = [];
  for (const line of lines) {
    const joined = line.items.map((x) => x.str).join('');
    const ar = (joined.match(AR_LETTER) || []).length;
    const lat = (joined.match(LAT_LETTER) || []).length;
    const rtl = ar > lat;
    const seq = [...line.items].sort((a, b) => (rtl ? (b.x + b.w) - (a.x + a.w) : a.x - b.x));
    if (rtl) {
      // keep runs of left-to-right items (numbers, Latin words) in their visual order
      for (let i = 0; i < seq.length;) {
        if (!isLtrItem(seq[i].str)) { i++; continue; }
        let j = i;
        // extend over further LTR items, and separators only when another LTR item follows them
        for (;;) {
          if (j + 1 < seq.length && isLtrItem(seq[j + 1].str)) { j++; continue; }
          if (j + 2 < seq.length && /^[\s.,:/\-]+$/.test(seq[j + 1].str) && isLtrItem(seq[j + 2].str)) { j += 2; continue; }
          break;
        }
        const run = seq.slice(i, j + 1).reverse();
        seq.splice(i, run.length, ...run);
        i = j + 1;
      }
    }
    let s = '';
    let prev = null;
    for (const it of seq) {
      if (/^[\u064B-\u065F\u0670\s]+$/.test(it.str)) { s += it.str.trim(); continue; } // lone harakat
      if (prev) {
        const ltrPair = isLtrItem(prev.str) && isLtrItem(it.str);
        const gap = rtl && !ltrPair ? prev.x - (it.x + it.w) : it.x - (prev.x + prev.w);
        if (gap > Math.max(1, Math.min(prev.h, it.h) * 0.18) && !/\s$/.test(s) && !/^\s/.test(it.str)) s += ' ';
      }
      s += it.str;
      prev = it;
    }
    s = s.replace(/\s+/g, ' ').trim();
    // in right-to-left lines a percent sign is sometimes drawn before the number: "%25" → "25%"
    if (rtl) s = s.replace(/(^|[\s(])[%٪]\s?(\d[\d.,]*)/g, '$1$2%');
    out.push(s);
  }
  return out.filter(Boolean).join('\n');
}

async function extractPdf(buffer) {
  const pdfjs = await loadPdfjs();
  let doc;
  try {
    const task = pdfjs.getDocument({
      data: new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength),
      isEvalSupported: false,
      disableFontFace: true,
      useSystemFonts: false,
      stopAtErrors: false,
      verbosity: 0,
      enableXfa: false,
      isOffscreenCanvasSupported: false,
      useWorkerFetch: false,
      disableAutoFetch: true,
      disableStream: true,
    });
    doc = await task.promise;
  } catch (e) {
    const name = e && e.name;
    if (name === 'PasswordException') throw new HujjaError('encrypted', 'pdf: password protected');
    if (name === 'InvalidPDFException') throw new HujjaError('corrupt', `pdf: ${e.message}`);
    throw new HujjaError('corrupt', `pdf: ${(e && e.message) || e}`);
  }
  try {
    if (doc.numPages > MAX_PAGES) throw new HujjaError('too_large', `pdf: ${doc.numPages} pages`);
    const sections = [];
    let visualFixed = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      let text = '';
      try {
        const page = await doc.getPage(i);
        const content = await page.getTextContent({ includeMarkedContent: false, disableNormalization: false });
        text = buildLines(content.items);
        page.cleanup();
      } catch {
        // an unreadable page should not sink the whole document
        continue;
      }
      const fixed = fixVisualOrder(text);
      if (fixed !== text.replace(/[ﭐ-﷿ﹰ-﻿]/g, (c) => c.normalize('NFKC'))) visualFixed++;
      const clean = cleanForDisplay(fixed);
      if (!clean) continue;
      const firstLine = clean.split('\n').find((l) => l.trim().length >= 3) || '';
      sections.push({ index: i, kind: 'page', title: firstLine.slice(0, 120).trim(), body: clean, notes: '', hidden: false });
    }
    return { type: 'pdf', sections, meta: { pages: doc.numPages, visualOrderFixedPages: visualFixed } };
  } finally {
    try { await doc.destroy(); } catch { /* ignore */ }
  }
}

module.exports = { extractPdf, fixVisualOrder, buildLines };
