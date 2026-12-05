'use strict';
/**
 * Fuzzing: thousands of damaged variants of the real fixtures (random byte flips, truncation,
 * inserted garbage, and structure-aware corruption of the XML inside Office/ODF packages).
 * Every file must either be read or rejected with a known error code, within the time limit.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { extractDocument } = require('../../src/core/extract');
const { analyze } = require('../../src/core/engine/engine');

const KNOWN = new Set(['unsupported', 'legacy_format', 'encrypted', 'corrupt', 'too_large', 'empty', 'no_text', 'not_found', 'wrong_type']);
const FIX = path.join(__dirname, '..', 'fixtures', 'files');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'hujja-fuzz-'));
const N = Number(process.env.FUZZ_N || 220);
let seed = 1234567;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const ri = (n) => Math.floor(rnd() * n);

function mutateBytes(buf) {
  const b = Buffer.from(buf);
  const kind = ri(4);
  if (kind === 0) { const n = 1 + ri(60); for (let i = 0; i < n; i++) b[ri(b.length)] = ri(256); return b; }
  if (kind === 1) return b.subarray(0, Math.max(1, ri(b.length)));
  if (kind === 2) { const at = ri(b.length); return Buffer.concat([b.subarray(0, at), Buffer.from(Array.from({ length: 1 + ri(400) }, () => ri(256))), b.subarray(at)]); }
  const a = ri(b.length); const len = Math.min(b.length - a, 1 + ri(2000));
  return Buffer.concat([b, b.subarray(a, a + len)]);
}

// minimal ZIP writer (stored + deflate) for structure-aware mutations
function crc32(buf) {
  let c; const table = crc32.t || (crc32.t = Array.from({ length: 256 }, (_, n) => { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  let crc = 0xFFFFFFFF; for (const x of buf) crc = table[(crc ^ x) & 0xFF] ^ (crc >>> 8); return (crc ^ 0xFFFFFFFF) >>> 0;
}
function writeZip(entries) {
  const parts = []; const central = []; let off = 0;
  for (const [name, data] of entries) {
    const nb = Buffer.from(name); const comp = zlib.deflateRawSync(data); const crc = crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nb.length, 26);
    parts.push(lh, nb, comp);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10); ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(off, 42);
    central.push(ch, nb); off += 30 + nb.length + comp.length;
  }
  const cd = Buffer.concat(central); const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, end]);
}
async function readZipEntries(file) {
  const yauzl = require('yauzl');
  return new Promise((res, rej) => {
    yauzl.open(file, { lazyEntries: true }, (e, z) => {
      if (e) return rej(e);
      const out = [];
      z.on('entry', (en) => z.openReadStream(en, (e2, s) => { if (e2) return rej(e2); const c = []; s.on('data', (d) => c.push(d)); s.on('end', () => { out.push([en.fileName, Buffer.concat(c)]); z.readEntry(); }); }));
      z.on('end', () => res(out)); z.readEntry();
    });
  });
}
const XML_NOISE = ['<', '>', '</a:t>', '<a:t>', '&amp;', '&bogus;', '<!DOCTYPE x [<!ENTITY a "b">]>', '\u0000', '<![CDATA[', ']]>', '<p:sldIdLst><p:sldId r:id="rId999"/></p:sldIdLst>', '"', '<w:p><w:r><w:t>', 'ـ'.repeat(5000)];
function mutateXml(txt) {
  const kind = ri(3);
  if (kind === 0) return txt.slice(0, ri(txt.length));
  if (kind === 1) { const at = ri(txt.length); return txt.slice(0, at) + XML_NOISE[ri(XML_NOISE.length)] + txt.slice(at); }
  return txt.replace(/r:id="rId\d+"/g, () => `r:id="rId${ri(30)}"`).replace(/Target="[^"]+"/, 'Target="../../../../x.xml"');
}

async function main() {
  const seeds = ['en_pitch.pptx', 'ar_thesis.pptx', 'en_proposal.docx', 'ar_proposal.docx', 'en_report.pdf', 'ar_visual.pdf', 'ar_logical.pdf', 'client.odp', 'scope.odt', 'utf8.txt', 'notes.md', 'cp1256.txt'];
  const stats = { files: 0, read: 0, rejected: {}, failures: [], slowest: 0 };
  let k = 0;
  for (const name of seeds) {
    const src = fs.readFileSync(path.join(FIX, name));
    const ext = path.extname(name);
    const zipEntries = /\.(pptx|docx|odp|odt)$/.test(name) ? await readZipEntries(path.join(FIX, name)) : null;
    for (let i = 0; i < N; i++) {
      let data;
      if (zipEntries && i % 2 === 0) {
        const entries = zipEntries.map(([n, d]) => [n, d]);
        const xmlIdx = entries.map((e, j) => (/\.(xml|rels)$/.test(e[0]) ? j : -1)).filter((j) => j >= 0);
        const j = xmlIdx[ri(xmlIdx.length)];
        entries[j] = [entries[j][0], Buffer.from(mutateXml(entries[j][1].toString('utf8')), 'utf8')];
        data = writeZip(entries);
      } else {
        data = mutateBytes(src);
      }
      const f = path.join(OUT, `f${k++}${ext}`);
      fs.writeFileSync(f, data);
      stats.files++;
      const t0 = Date.now();
      try {
        const doc = await extractDocument(f);
        analyze({ docName: 'f', sections: doc.sections, persona: ['academic', 'investor', 'client'][k % 3], lang: 'auto', maxQuestions: 20 });
        stats.read++;
      } catch (e) {
        if (!e || !KNOWN.has(e.code)) stats.failures.push({ file: path.basename(f), seed: name, err: String(e && e.stack || e).slice(0, 300) });
        else stats.rejected[e.code] = (stats.rejected[e.code] || 0) + 1;
      }
      const ms = Date.now() - t0;
      stats.slowest = Math.max(stats.slowest, ms);
      if (ms > 10000) stats.failures.push({ file: path.basename(f), seed: name, err: `slow: ${ms} ms` });
    }
  }
  console.log(JSON.stringify({ files: stats.files, read: stats.read, rejected: stats.rejected, slowestMs: stats.slowest, failures: stats.failures.length }, null, 1));
  for (const x of stats.failures.slice(0, 15)) console.log('FAIL', x.seed, x.file, x.err);
  fs.rmSync(OUT, { recursive: true, force: true });
  process.exit(stats.failures.length ? 1 : 0);
}
main();
