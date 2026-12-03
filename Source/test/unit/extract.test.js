'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { extractDocument } = require('../../src/core/extract');

const F = (n) => path.join(__dirname, '..', 'fixtures', 'files', n);
const all = (r) => r.sections.map((s) => `${s.title}\n${s.body}\n${s.notes}`).join('\n');

async function code(name) {
  try { await extractDocument(F(name)); return 'ok'; } catch (e) { return e.code; }
}

test('pptx: slide order, titles, tables, groups, chart titles, notes and hidden slides', async () => {
  const r = await extractDocument(F('en_pitch.pptx'));
  assert.equal(r.type, 'pptx');
  assert.equal(r.sections.length, 9);
  assert.deepEqual(r.sections.map((s) => s.index), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(r.sections[1].title, 'The problem');
  assert.match(r.sections[4].body, /CAC \| \$420 \| blended/);
  assert.match(r.sections[4].body, /Gross margin 71% at scale/); // inside a group shape
  assert.match(r.sections[5].body, /Paying sites per quarter/); // chart title
  assert.match(r.sections[2].notes, /Studies show installers/);
  assert.equal(r.sections[7].hidden, true);
  assert.equal(r.meta.hiddenSlides, 1);
});

test('pptx: Arabic deck keeps text, Arabic-Indic digits and notes', async () => {
  const r = await extractDocument(F('ar_thesis.pptx'));
  assert.match(all(r), /١٨٪/);
  assert.match(r.sections[3].notes, /تشير الدراسات/);
});

test('docx: headings become sections, tables are read, deleted (tracked) text is ignored', async () => {
  const r = await extractDocument(F('en_proposal.docx'));
  assert.equal(r.type, 'docx');
  assert.deepEqual(r.sections.map((s) => s.title).slice(1, 4), ['Objectives', 'Work plan', 'Budget']);
  assert.match(all(r), /Prototype \| 6/);
  assert.doesNotMatch(all(r), /DELETEDTEXT/);
});

test('docx without headings is chunked by paragraph numbers', async () => {
  const r = await extractDocument(F('noheadings.docx'));
  assert.ok(r.sections.length >= 3);
  assert.equal(r.sections[0].kind, 'paragraph');
  assert.equal(r.sections[0].index, 1);
  assert.ok(r.sections[1].index > 1);
});

test('pdf: English pages, Arabic visual-order and glyph-positioned Arabic come out in reading order', async () => {
  const en = await extractDocument(F('en_report.pdf'));
  assert.equal(en.sections.length, 3);
  assert.match(all(en), /We recommend approval of the pilot extension/);
  const vis = await extractDocument(F('ar_visual.pdf'));
  assert.match(all(vis), /هذا النظام هو الأفضل في السوق/);
  assert.match(all(vis), /محددات واضحة/);
  const log = await extractDocument(F('ar_logical.pdf'));
  assert.match(all(log), /من المتوقع أن يخفض المشروع التكاليف بنسبة 25%/);
});

test('OpenDocument presentation and text', async () => {
  const p = await extractDocument(F('client.odp'));
  assert.equal(p.sections.length, 2);
  assert.equal(p.sections[0].title, 'Client proposal');
  assert.match(p.sections[0].notes, /support SLA/);
  const t = await extractDocument(F('scope.odt'));
  assert.deepEqual(t.sections.map((s) => s.title), ['Scope', 'Security']);
  assert.match(all(t), /Fee \| \$9,000/);
});

test('text: UTF-8, UTF-16 with BOM, Windows-1256 Arabic, Markdown headings without code blocks', async () => {
  assert.match(all(await extractDocument(F('utf8.txt'))), /ROI is 22%/);
  assert.match(all(await extractDocument(F('utf16.txt'))), /نوصي بالموافقة/);
  assert.match(all(await extractDocument(F('cp1256.txt'))), /نتوقع أن يرتفع الإنتاج/);
  const md = await extractDocument(F('notes.md'));
  assert.deepEqual(md.sections.map((s) => s.title), ['Talk outline', 'Method']);
  assert.doesNotMatch(all(md), /999999/);
});

test('hostile and damaged files fail with clear error codes', async () => {
  const expected = {
    'empty.pptx': 'empty', 'truncated.pptx': 'corrupt', 'random.pdf': 'corrupt', 'notapdf.pdf': 'corrupt',
    'legacy.ppt': 'legacy_format', 'protected.docx': 'encrypted', 'encrypted.pdf': 'encrypted', 'binary.txt': 'unsupported',
    'wrongtype.pptx': 'wrong_type', 'bomb.docx': 'too_large', 'lol.docx': 'corrupt', 'deep.docx': 'corrupt',
    'traversal.pptx': 'corrupt', 'scanned.pdf': 'no_text', 'blank.txt': 'no_text',
  };
  for (const [name, c] of Object.entries(expected)) assert.equal(await code(name), c, name);
  assert.equal(await code('missing-file.pptx'), 'not_found');
  assert.equal(await code('whatever.exe'), 'unsupported');
});

test('a directory with a document extension is refused', async () => {
  const fs = require('fs'); const os = require('os');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'hd-')); const fake = path.join(d, 'folder.pptx');
  fs.mkdirSync(fake);
  await assert.rejects(extractDocument(fake), (e) => e.code === 'unsupported');
});
