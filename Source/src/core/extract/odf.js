'use strict';
/** OpenDocument presentation (.odp) and text (.odt) extraction. */
const { parseXml, walk, findFirst } = require('./xml');
const { HujjaError } = require('./errors');
const { cleanForDisplay } = require('../normalize');
const { blocksToSections } = require('./ooxml');

function odfText(node) {
  let s = '';
  const rec = (n) => {
    for (const c of n.c) {
      if (typeof c === 'string') { s += c; continue; }
      switch (c.n) {
        case 'text:s': s += ' '.repeat(Math.min(8, Number(c.a['text:c'] || 1))); break;
        case 'text:tab': s += ' '; break;
        case 'text:line-break': s += '\n'; break;
        case 'text:note': case 'office:annotation': case 'text:tracked-changes': break;
        case 'text:p': case 'text:h': rec(c); s += '\n'; break;
        default: rec(c);
      }
    }
  };
  rec(node);
  return s.replace(/\n{2,}/g, '\n').trim();
}

async function extractOdp(zip) {
  const xml = await zip.readText('content.xml');
  if (!xml) throw new HujjaError('corrupt', 'odp: no content');
  const root = parseXml(xml);
  const pages = [];
  walk(root, (el) => { if (el.n === 'draw:page') { pages.push(el); return false; } return true; });
  if (pages.length > 2000) throw new HujjaError('too_large', 'odp: too many slides');
  const sections = pages.map((page, i) => {
    let title = '';
    const body = [];
    let notes = '';
    for (const c of page.c) {
      if (typeof c === 'string') continue;
      if (c.n === 'presentation:notes') { notes = odfText(c); continue; }
      const cls = c.a['presentation:class'];
      if (cls === 'page-number' || cls === 'footer' || cls === 'date-time' || cls === 'header') continue;
      const t = odfText(c);
      if (!t) continue;
      if (cls === 'title' && !title) title = t.replace(/\s*\n\s*/g, ' ');
      else body.push(t);
    }
    return { index: i + 1, kind: 'slide', title: cleanForDisplay(title), body: cleanForDisplay(body.join('\n')), notes: cleanForDisplay(notes), hidden: false };
  });
  return { type: 'odp', sections, meta: { slides: pages.length } };
}

async function extractOdt(zip) {
  const xml = await zip.readText('content.xml');
  if (!xml) throw new HujjaError('corrupt', 'odt: no content');
  const root = parseXml(xml);
  const text = findFirst(root, 'office:text');
  if (!text) throw new HujjaError('corrupt', 'odt: no text body');
  const blocks = [];
  const visit = (node) => {
    for (const el of node.c) {
      if (typeof el === 'string') continue;
      if (el.n === 'text:h') {
        const t = odfText(el);
        if (t) blocks.push({ heading: Math.max(0, Number(el.a['text:outline-level'] || 1) - 1), text: t });
      } else if (el.n === 'text:p') {
        const t = odfText(el);
        if (t) blocks.push({ heading: null, text: t });
      } else if (el.n === 'table:table') {
        const rows = [];
        walk(el, (r) => {
          if (r.n === 'table:table-row') {
            const cells = r.c.filter((x) => typeof x !== 'string' && x.n === 'table:table-cell').map((x) => odfText(x).replace(/\n+/g, ' ')).filter(Boolean);
            if (cells.length) rows.push(cells.join(' | '));
            return false;
          }
          return true;
        });
        if (rows.length) blocks.push({ heading: null, text: rows.join('\n') });
      } else if (el.n === 'text:list' || el.n === 'text:list-item' || el.n === 'text:section' || el.n === 'text:list-header') {
        visit(el);
      }
    }
  };
  visit(text);
  return { type: 'odt', ...blocksToSections(blocks), meta: { paragraphs: blocks.length } };
}

module.exports = { extractOdp, extractOdt };
