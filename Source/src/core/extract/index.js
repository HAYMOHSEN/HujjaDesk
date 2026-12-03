'use strict';
/**
 * Entry point: validates a file by size and magic bytes (not just by extension)
 * and dispatches to the right extractor.
 */
const fs = require('fs');
const path = require('path');
const { HujjaError } = require('./errors');
const { openZip } = require('./safezip');
const { extractPptx, extractDocx } = require('./ooxml');
const { extractOdp, extractOdt } = require('./odf');
const { extractPdf } = require('./pdf');
const { extractText } = require('./text');

const SUPPORTED = ['pptx', 'docx', 'pdf', 'odp', 'odt', 'txt', 'md'];
const LEGACY = ['ppt', 'pps', 'pot', 'doc', 'dot', 'rtf', 'key', 'pages', 'wpd'];
const LIMITS = {
  pdf: 300 * 1024 * 1024,
  pptx: 500 * 1024 * 1024, // decks embed media; only the XML parts are read
  odp: 500 * 1024 * 1024,
  docx: 200 * 1024 * 1024,
  odt: 200 * 1024 * 1024,
  txt: 20 * 1024 * 1024,
  md: 20 * 1024 * 1024,
};
const MAX_TOTAL_CHARS = 4 * 1024 * 1024;

function extOf(p) {
  return path.extname(String(p || '')).slice(1).toLowerCase();
}

async function readHead(filePath, n) {
  const fh = await fs.promises.open(filePath, 'r');
  try {
    const buf = Buffer.alloc(n);
    const { bytesRead } = await fh.read(buf, 0, n, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await fh.close();
  }
}

function checkFileInfo(filePath) {
  const ext = extOf(filePath);
  if (LEGACY.includes(ext)) throw new HujjaError('legacy_format', ext);
  if (!SUPPORTED.includes(ext)) throw new HujjaError('unsupported', ext || 'no extension');
  return ext;
}

/**
 * @param {string} filePath
 * @returns {Promise<{type:string, sections:Array, meta:object, truncated:boolean}>}
 */
async function extractDocument(filePath) {
  const ext = checkFileInfo(filePath);
  let st;
  try {
    st = await fs.promises.stat(filePath);
  } catch (e) {
    throw new HujjaError('not_found', e.code || 'stat failed');
  }
  if (!st.isFile()) throw new HujjaError('unsupported', 'not a file');
  if (st.size === 0) throw new HujjaError('empty', '0 bytes');
  if (st.size > LIMITS[ext]) throw new HujjaError('too_large', `${st.size} bytes`);

  let head;
  try {
    head = await readHead(filePath, 1024);
  } catch (e) {
    throw new HujjaError('not_found', e.code || 'read failed');
  }
  const isZip = head.length >= 4 && head[0] === 0x50 && head[1] === 0x4B && (head[2] === 0x03 || head[2] === 0x05) && (head[3] === 0x04 || head[3] === 0x06);
  const isOle = head.length >= 8 && head.readUInt32BE(0) === 0xD0CF11E0 && head.readUInt32BE(4) === 0xA1B11AE1;
  const isPdf = head.includes(Buffer.from('%PDF-'));

  let result;
  if (ext === 'pptx' || ext === 'docx' || ext === 'odp' || ext === 'odt') {
    if (isOle) {
      // password-protected Office files are stored as an OLE container; so are old .ppt/.doc renamed
      throw new HujjaError(ext === 'pptx' || ext === 'docx' ? 'encrypted' : 'corrupt', 'ole container');
    }
    if (!isZip) throw new HujjaError('corrupt', 'not a zip package');
    const zip = await openZip(filePath);
    try {
      if (ext === 'pptx') {
        if (!zip.has('ppt/presentation.xml')) throw new HujjaError(zip.has('word/document.xml') ? 'wrong_type' : 'corrupt', 'pptx without presentation');
        result = await extractPptx(zip);
      } else if (ext === 'docx') {
        if (!zip.has('word/document.xml')) throw new HujjaError(zip.has('ppt/presentation.xml') ? 'wrong_type' : 'corrupt', 'docx without document');
        result = await extractDocx(zip);
      } else if (ext === 'odp') {
        result = await extractOdp(zip);
      } else {
        result = await extractOdt(zip);
      }
    } finally {
      zip.close();
    }
  } else if (ext === 'pdf') {
    if (!isPdf) throw new HujjaError('corrupt', 'no PDF header');
    const buf = await fs.promises.readFile(filePath);
    result = await extractPdf(buf);
  } else {
    if (isZip || isPdf || isOle) throw new HujjaError('unsupported', 'binary content in text file');
    const buf = await fs.promises.readFile(filePath);
    result = extractText(buf, ext);
  }

  // drop empty sections, cap total text
  let total = 0;
  let truncated = false;
  const sections = [];
  for (const s of result.sections) {
    if (!(s.title || s.body || s.notes)) continue;
    const size = (s.title || '').length + (s.body || '').length + (s.notes || '').length;
    if (total + size > MAX_TOTAL_CHARS) { truncated = true; break; }
    total += size;
    sections.push(s);
  }
  if (!sections.length || !sections.some((s) => /[\p{L}\p{N}]/u.test(`${s.title}${s.body}${s.notes}`))) {
    throw new HujjaError('no_text', result.type);
  }
  return { type: result.type, sections, meta: { ...result.meta, fileSize: st.size }, truncated };
}

module.exports = { extractDocument, SUPPORTED, LEGACY, LIMITS, extOf, checkFileInfo };
