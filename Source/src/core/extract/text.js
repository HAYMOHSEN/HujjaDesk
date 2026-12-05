'use strict';
/** Plain text and Markdown extraction with encoding detection. */
const { HujjaError } = require('./errors');
const { cleanForDisplay, wordCount } = require('../normalize');
const { blocksToSections } = require('./ooxml');

function decode(buf) {
  if (buf.length >= 3 && buf[0] === 0xEF && buf[1] === 0xBB && buf[2] === 0xBF) return buf.subarray(3).toString('utf8');
  if (buf.length >= 2 && buf[0] === 0xFF && buf[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf.subarray(2));
  if (buf.length >= 2 && buf[0] === 0xFE && buf[1] === 0xFF) return new TextDecoder('utf-16be').decode(buf.subarray(2));

  // binary check (no BOM): NUL bytes in the first 8 KB
  const head = buf.subarray(0, 8192);
  let nul = 0;
  for (const b of head) if (b === 0) nul++;
  if (nul > 0) {
    // UTF-16 without BOM has NULs in alternating positions
    let even = 0; let odd = 0;
    for (let i = 0; i < head.length; i++) if (head[i] === 0) (i % 2 ? odd++ : even++);
    if (odd > head.length * 0.3 && even === 0) return new TextDecoder('utf-16le').decode(buf);
    if (even > head.length * 0.3 && odd === 0) return new TextDecoder('utf-16be').decode(buf);
    throw new HujjaError('unsupported', 'binary content');
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    // legacy single-byte: Arabic Windows code page if most high bytes are in its letter range
    let high = 0; let arabicish = 0;
    for (const b of buf.subarray(0, 65536)) {
      if (b >= 0x80) { high++; if (b >= 0xC1 && b <= 0xFE) arabicish++; }
    }
    const enc = high && arabicish / high > 0.6 ? 'windows-1256' : 'windows-1252';
    return new TextDecoder(enc).decode(buf);
  }
}

function extractText(buf, ext) {
  const raw = decode(buf);
  // control-character heavy content is not text
  const sample = raw.slice(0, 20000);
  // eslint-disable-next-line no-control-regex
  const ctrl = (sample.match(/[\u0000-\u0008\u000E-\u001F]/g) || []).length;
  if (sample.length && ctrl / sample.length > 0.02) throw new HujjaError('unsupported', 'binary content');
  const text = raw.replace(/\r\n?/g, '\n');

  const blocks = [];
  if (ext === 'md') {
    let para = [];
    let inFence = false;
    const flush = () => { if (para.length) { blocks.push({ heading: null, text: para.join('\n') }); para = []; } };
    for (const line of text.split('\n')) {
      if (/^\s*```/.test(line)) { inFence = !inFence; continue; }
      if (inFence) continue;
      const h = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
      if (h) { flush(); blocks.push({ heading: h[1].length - 1, text: h[2] }); continue; }
      if (!line.trim()) { flush(); continue; }
      para.push(line.replace(/^\s*[-*+]\s+/, '').replace(/[*_`]{1,3}/g, ''));
    }
    flush();
  } else {
    for (const b of text.split(/\n\s*\n/)) if (b.trim()) blocks.push({ heading: null, text: b.trim() });
  }
  const res = blocksToSections(blocks);
  // keep paragraphs of plain text findable: blocksToSections already chunks by ~220 words
  return { type: ext, sections: res.sections.map((s) => ({ ...s, body: cleanForDisplay(s.body) })), meta: { words: wordCount(text) } };
}

module.exports = { extractText, decode };
