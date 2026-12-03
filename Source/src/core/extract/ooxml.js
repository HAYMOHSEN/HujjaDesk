'use strict';
/** PowerPoint (.pptx) and Word (.docx) text extraction. */
const path = require('path').posix;
const { parseXml, walk, findFirst, children } = require('./xml');
const { HujjaError } = require('./errors');
const { cleanForDisplay, wordCount } = require('../normalize');

const MAX_SLIDES = 2000;

function resolveTarget(baseDir, target) {
  if (!target) return '';
  let t = target.replace(/\\/g, '/');
  if (t.startsWith('/')) return t.slice(1);
  return path.normalize(path.join(baseDir, t)).replace(/^\/+/, '');
}

async function readRels(zip, partPath) {
  const dir = path.dirname(partPath);
  const relsPath = path.join(dir, '_rels', `${path.basename(partPath)}.rels`);
  const xml = await zip.readText(relsPath, 8 * 1024 * 1024);
  const out = [];
  if (!xml) return out;
  const root = parseXml(xml);
  walk(root, (el) => {
    if (el.n === 'Relationship') {
      if (el.a.TargetMode === 'External') return false;
      out.push({ id: el.a.Id, type: el.a.Type || '', target: resolveTarget(dir, el.a.Target) });
      return false;
    }
    return true;
  });
  return out;
}

/* ------------------------------- PowerPoint ------------------------------- */

function paragraphText(p) {
  let s = '';
  walk(p, (el) => {
    if (el.n === 'a:t') { for (const c of el.c) if (typeof c === 'string') s += c; return false; }
    if (el.n === 'a:br') { s += '\n'; return false; }
    if (el.n === 'a:tab') { s += ' '; return false; }
    return true;
  });
  return s;
}

function txBodyText(node) {
  const paras = [];
  walk(node, (el) => {
    if (el.n === 'a:p') { paras.push(paragraphText(el)); return false; }
    return true;
  });
  return paras.map((x) => x.trim()).filter(Boolean).join('\n');
}

function tableText(tbl) {
  const rows = [];
  for (const tr of children(tbl, 'a:tr')) {
    const cells = children(tr, 'a:tc').map((tc) => txBodyText(tc).replace(/\n+/g, ' ').trim()).filter(Boolean);
    if (cells.length) rows.push(cells.join(' | '));
  }
  return rows.join('\n');
}

function placeholderType(sp) {
  const ph = findFirst(sp, 'p:ph');
  if (!ph) return null;
  return ph.a.type || 'body';
}

function slideTexts(root) {
  let title = '';
  const body = [];
  walk(root, (el) => {
    if (el.n === 'p:sp') {
      const type = placeholderType(el);
      if (type && ['sldNum', 'dt', 'ftr', 'hdr', 'sldImg'].includes(type)) return false;
      const txBody = findFirst(el, 'p:txBody');
      if (!txBody) return false;
      const text = txBodyText(txBody);
      if (!text) return false;
      if ((type === 'title' || type === 'ctrTitle') && !title) title = text.replace(/\s*\n\s*/g, ' ');
      else body.push(text);
      return false;
    }
    if (el.n === 'a:tbl') { const t = tableText(el); if (t) body.push(t); return false; }
    return true;
  });
  return { title, body };
}

function chartText(root) {
  const parts = [];
  walk(root, (el) => {
    if (el.n === 'c:title' || el.n === 'c:tx') {
      let s = '';
      walk(el, (x) => {
        if (x.n === 'a:t' || x.n === 'c:v') { for (const c of x.c) if (typeof c === 'string') s += `${c} `; return false; }
        return true;
      });
      if (s.trim()) parts.push(s.trim());
      return false;
    }
    return true;
  });
  return [...new Set(parts)].slice(0, 30).join(' · ');
}

async function extractPptx(zip) {
  const presXml = await zip.readText('ppt/presentation.xml', 16 * 1024 * 1024);
  if (!presXml) throw new HujjaError('corrupt', 'pptx: no presentation part');
  const pres = parseXml(presXml);
  const rels = await readRels(zip, 'ppt/presentation.xml');
  const relById = new Map(rels.map((r) => [r.id, r]));
  const order = [];
  const sldIdLst = findFirst(pres, 'p:sldIdLst');
  if (sldIdLst) {
    for (const s of children(sldIdLst, 'p:sldId')) {
      const rid = s.a['r:id'];
      const rel = relById.get(rid);
      if (rel) order.push(rel.target);
    }
  }
  if (!order.length) {
    // fall back to file names (slide1.xml, slide2.xml …)
    const names = zip.names().filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
    names.sort((a, b) => Number(a.match(/(\d+)\.xml$/)[1]) - Number(b.match(/(\d+)\.xml$/)[1]));
    order.push(...names);
  }
  if (order.length > MAX_SLIDES) throw new HujjaError('too_large', 'pptx: too many slides');

  const sections = [];
  let idx = 0;
  for (const slidePath of order) {
    idx++;
    const xml = await zip.readText(slidePath);
    if (!xml) continue;
    const root = parseXml(xml);
    const sld = findFirst(root, 'p:sld');
    const hidden = !!(sld && sld.a.show === '0');
    const { title, body } = slideTexts(root);

    let notes = '';
    let chart = '';
    const srels = await readRels(zip, slidePath);
    for (const r of srels) {
      if (/\/notesSlide$/.test(r.type)) {
        const nx = await zip.readText(r.target, 8 * 1024 * 1024);
        if (nx) {
          const nroot = parseXml(nx);
          const t = slideTexts(nroot);
          notes = [t.title, ...t.body].filter(Boolean).join('\n');
        }
      } else if (/\/chart$/.test(r.type)) {
        const cx = await zip.readText(r.target, 16 * 1024 * 1024);
        if (cx) {
          const c = chartText(parseXml(cx));
          if (c) chart += (chart ? ' · ' : '') + c;
        }
      }
    }
    if (chart) body.push(chart);
    const bodyText = cleanForDisplay(body.join('\n'));
    const titleText = cleanForDisplay(title);
    const notesText = cleanForDisplay(notes);
    sections.push({
      index: idx, kind: 'slide', title: titleText, body: bodyText, notes: notesText, hidden,
    });
  }
  return { type: 'pptx', sections, meta: { slides: order.length, hiddenSlides: sections.filter((s) => s.hidden).length, hasNotes: sections.some((s) => s.notes) } };
}

/* ---------------------------------- Word ---------------------------------- */

async function loadStyles(zip) {
  const map = new Map();
  const xml = await zip.readText('word/styles.xml', 16 * 1024 * 1024);
  if (!xml) return map;
  const root = parseXml(xml);
  walk(root, (el) => {
    if (el.n === 'w:style') {
      const id = el.a['w:styleId'];
      const nameEl = findFirst(el, 'w:name');
      const basedOn = findFirst(el, 'w:basedOn');
      const outline = findFirst(el, 'w:outlineLvl');
      map.set(id, {
        name: nameEl ? String(nameEl.a['w:val'] || '') : '',
        basedOn: basedOn ? basedOn.a['w:val'] : null,
        outline: outline ? Number(outline.a['w:val']) : null,
      });
      return false;
    }
    return true;
  });
  return map;
}

function styleInfo(styles, id) {
  let cur = id;
  let name = '';
  let outline = null;
  for (let i = 0; cur && i < 12; i++) {
    const s = styles.get(cur);
    if (!s) break;
    if (!name) name = s.name;
    if (outline === null && s.outline !== null) outline = s.outline;
    cur = s.basedOn;
  }
  return { name: name.toLowerCase(), outline };
}

function wParagraphText(p) {
  let s = '';
  walk(p, (el) => {
    switch (el.n) {
      case 'w:t': for (const c of el.c) if (typeof c === 'string') s += c; return false;
      case 'w:tab': s += ' '; return false;
      case 'w:br': case 'w:cr': s += '\n'; return false;
      case 'w:noBreakHyphen': s += '-'; return false;
      case 'w:delText': case 'w:instrText': case 'w:del': case 'w:fldData': return false; // deleted text, field codes
      case 'w:pPr': case 'w:rPr': return false;
      default: return true;
    }
  });
  return s;
}

async function extractDocx(zip) {
  const xml = await zip.readText('word/document.xml');
  if (!xml) throw new HujjaError('corrupt', 'docx: no document part');
  const styles = await loadStyles(zip);
  const root = parseXml(xml);
  const body = findFirst(root, 'w:body');
  if (!body) throw new HujjaError('corrupt', 'docx: no body');

  /** blocks: {heading: level|null, text} */
  const blocks = [];
  const visit = (node) => {
    for (const el of node.c) {
      if (typeof el === 'string') continue;
      if (el.n === 'w:p') {
        const pStyle = findFirst(el, 'w:pStyle');
        const own = findFirst(el, 'w:outlineLvl');
        const info = styleInfo(styles, pStyle ? pStyle.a['w:val'] : null);
        if (/^toc\b|^toc \d|table of contents/.test(info.name)) continue;
        const text = wParagraphText(el).trim();
        if (!text) continue;
        let level = null;
        const m = info.name.match(/^heading\s*(\d)$/);
        if (m) level = Number(m[1]) - 1;
        else if (info.name === 'title') level = 0;
        else if (own) level = Number(own.a['w:val']);
        else if (info.outline !== null && info.outline < 9) level = info.outline;
        blocks.push({ heading: level !== null && level <= 8 ? level : null, text });
      } else if (el.n === 'w:tbl') {
        const rows = [];
        walk(el, (x) => {
          if (x.n === 'w:tr') {
            const cells = [];
            for (const tc of children(x, 'w:tc')) {
              const t = [];
              walk(tc, (y) => { if (y.n === 'w:p') { const pt = wParagraphText(y).trim(); if (pt) t.push(pt); return false; } return true; });
              if (t.length) cells.push(t.join(' '));
            }
            if (cells.length) rows.push(cells.join(' | '));
            return false;
          }
          return true;
        });
        if (rows.length) blocks.push({ heading: null, text: rows.join('\n') });
      } else if (el.n === 'w:sdt' || el.n === 'w:sdtContent' || el.n === 'w:ins' || el.n === 'w:customXml' || el.n === 'w:smartTag') {
        visit(el);
      }
    }
  };
  visit(body);
  return { type: 'docx', ...blocksToSections(blocks), meta: { paragraphs: blocks.length } };
}

/**
 * Turns paragraphs (+ heading levels) into sections. Splits at heading levels 0–1;
 * documents without headings are chunked by paragraph numbers (~220 words each).
 */
function blocksToSections(blocks) {
  const hasHeadings = blocks.some((b) => b.heading !== null && b.heading <= 1);
  const sections = [];
  if (hasHeadings) {
    let cur = null;
    let n = 0;
    for (const b of blocks) {
      if (b.heading !== null && b.heading <= 1) {
        if (cur && (cur.body.length || cur.title)) sections.push(cur);
        n++;
        cur = { index: n, kind: 'section', title: cleanForDisplay(b.text).slice(0, 300), body: [], notes: '', hidden: false };
      } else {
        if (!cur) { n++; cur = { index: n, kind: 'section', title: '', body: [], notes: '', hidden: false }; }
        cur.body.push(b.text);
      }
    }
    if (cur && (cur.body.length || cur.title)) sections.push(cur);
    for (const s of sections) s.body = cleanForDisplay(s.body.join('\n'));
    return { sections };
  }
  let chunk = [];
  let words = 0;
  let start = 1;
  let p = 0;
  for (const b of blocks) {
    p++;
    if (!chunk.length) start = p;
    chunk.push(b.text);
    words += wordCount(b.text);
    if (words >= 220) {
      sections.push({ index: start, kind: 'paragraph', title: '', body: cleanForDisplay(chunk.join('\n')), notes: '', hidden: false });
      chunk = []; words = 0;
    }
  }
  if (chunk.length) sections.push({ index: start, kind: 'paragraph', title: '', body: cleanForDisplay(chunk.join('\n')), notes: '', hidden: false });
  return { sections };
}

module.exports = { extractPptx, extractDocx, blocksToSections, readRels, resolveTarget };
