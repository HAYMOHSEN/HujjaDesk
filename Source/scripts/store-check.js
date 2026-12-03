'use strict';
/**
 * Pre-submission checks for HujjaDesk. Run from the Source folder:  npm run store-check
 * Checks identity consistency, manifest tiles, package manifest, listing text rules
 * (including the account's own rejection history), screenshots and promotional images.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const arg = (name, def) => { const i = process.argv.indexOf(name); return i > 0 ? path.resolve(process.argv[i + 1]) : def; };
const handover = path.join(ROOT, '..', 'Handover');
const LISTING = arg('--listing', path.join(handover, 'Store'));
const ASSETS = arg('--assets', path.join(handover, 'Store'));
const MANIFEST = arg('--manifest', [path.join(ROOT, 'dist', 'AppxManifest.xml'), path.join(handover, 'Evidence', 'AppxManifest.xml')].find((p) => fs.existsSync(p)));

let fails = 0; let warns = 0;
const ok = (m) => console.log(`  PASS  ${m}`);
const bad = (m) => { fails++; console.log(`  FAIL  ${m}`); };
const warn = (m) => { warns++; console.log(`  WARN  ${m}`); };
const check = (c, m) => (c ? ok(m) : bad(m));

function pngSize(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) !== 0x89504E47) return null;
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: b[25] === 6 || b[25] === 4, bytes: b.length };
}
function yamlValue(text, key) {
  const m = text.match(new RegExp(`^\\s*${key}:\\s*([^#\\n]+)`, 'm'));
  return m ? m[1].trim() : null;
}

console.log('Identity');
const pkg = require(path.join(ROOT, 'package.json'));
const id = JSON.parse(fs.readFileSync(path.join(ROOT, 'store', 'identity.json'), 'utf8'));
const eb = fs.readFileSync(path.join(ROOT, 'electron-builder.yml'), 'utf8');
for (const [k, y] of [['identityName', 'identityName'], ['publisher', 'publisher'], ['publisherDisplayName', 'publisherDisplayName'], ['displayName', 'displayName'], ['applicationId', 'applicationId'], ['minVersion', 'minVersion']]) {
  check(yamlValue(eb, y) === id[k], `electron-builder.yml appx.${y} = identity.json ${k} (${id[k]})`);
}
check(/^CN=[0-9A-F-]{36}$/.test(id.publisher), 'publisher is a Partner Center CN (GUID)');
check(/^\d+\.\d+\.\d+$/.test(pkg.version), `package.json version ${pkg.version} → package version ${pkg.version}.0`);
check(id.identityName === 'Jotech.HujjaDesk' && id.publisher === 'CN=73B709AB-BF94-4318-AE43-BAAA136F59D9' && id.publisherDisplayName === 'Jotech', 'owner-confirmed Partner Center identity');

console.log('Manifest tiles (build/appx)');
const TILES = { 'StoreLogo.png': [50, 50], 'Square44x44Logo.png': [44, 44], 'SmallTile.png': [71, 71], 'Square150x150Logo.png': [150, 150], 'Wide310x150Logo.png': [310, 150], 'LargeTile.png': [310, 310] };
const appxDir = path.join(ROOT, 'build', 'appx');
const present = fs.readdirSync(appxDir);
check(!present.some((f) => /\.(scale|targetsize)-|\.contrast-|altform/i.test(f)), 'no scale/targetsize/contrast variants (avoids makepri)');
for (const [f, [w, h]] of Object.entries(TILES)) {
  const p = path.join(appxDir, f);
  const s = fs.existsSync(p) && pngSize(p);
  check(s && s.w === w && s.h === h, `${f} is ${w}×${h} PNG`);
}
check(present.filter((f) => f.endsWith('.png')).length === 6, 'exactly six tile images');

if (MANIFEST) {
  console.log(`Package manifest (${path.relative(process.cwd(), MANIFEST)})`);
  const m = fs.readFileSync(MANIFEST, 'utf8');
  check(m.includes(`Name="${id.identityName}"`), 'Identity Name matches identity.json');
  check(m.includes(`Publisher="${id.publisher}"`), 'Identity Publisher matches');
  check(m.includes(`Version="${pkg.version}.0"`), `Identity Version ${pkg.version}.0`);
  check(m.includes(`<PublisherDisplayName>${id.publisherDisplayName}</PublisherDisplayName>`), 'PublisherDisplayName matches');
  const caps = [...m.matchAll(/Capability Name="([^"]+)"/g)].map((x) => x[1]);
  check(caps.length === 1 && caps[0] === 'runFullTrust', `capabilities: ${caps.join(', ')}`);
  check(/MinVersion="10\.0\.17763\.0"/.test(m), 'MinVersion 10.0.17763.0');
  for (const l of id.languages) check(m.includes(`Resource Language="${l}"`), `declares language ${l}`);
} else warn('no AppxManifest.xml found (run the MSIX build first)');

console.log('Listing text');
const BRANDS = /\b(microsoft\s+(word|powerpoint|excel|office|teams)|powerpoint|ms word|excel|keynote|google|apple|iphone|ipad|android|mac(os)?|zoom|slack|teams|chatgpt|openai|gpt|claude|gemini|copilot|adobe|acrobat|libreoffice|openoffice|notion|canva|prezi|yoodli|orai)\b/i;
const LIMITS = { 'description.txt': 10000, 'short-description.txt': 1000, 'whats-new.txt': 1500, 'product-name.txt': 256 };
for (const lang of ['en', 'ar']) {
  const dir = path.join(LISTING, lang);
  if (!fs.existsSync(dir)) { bad(`missing listing folder ${lang}`); continue; }
  for (const f of fs.readdirSync(dir)) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8').trim();
    const brand = txt.match(BRANDS);
    check(!brand, `${lang}/${f}: no other brand names${brand ? ` (found “${brand[0]}”)` : ''}`);
    if (LIMITS[f]) check(txt.length <= LIMITS[f], `${lang}/${f}: ${txt.length} ≤ ${LIMITS[f]} characters`);
  }
  const desc = fs.readFileSync(path.join(dir, 'description.txt'), 'utf8');
  check(!/^\s*([-•*]|\d+[.)])\s/m.test(desc), `${lang}/description.txt is prose (no bullet list)`);
  check(!/\b(AI-powered|unlimited|free)\b/i.test(desc), `${lang}/description.txt makes no “AI-powered / unlimited / free” claim`);
  const feats = fs.readFileSync(path.join(dir, 'product-features.txt'), 'utf8').trim().split('\n');
  check(feats.length <= 20 && feats.every((l) => l.length <= 200), `${lang}/product-features.txt: ${feats.length} lines, each ≤ 200 characters`);
  const terms = fs.readFileSync(path.join(dir, 'search-terms.txt'), 'utf8').trim().split('\n');
  const words = terms.join(' ').split(/\s+/).length;
  check(terms.length <= 7 && terms.every((x) => x.length <= 30) && words <= 21, `${lang}/search-terms.txt: ${terms.length} terms, ${words} words`);
  const caps = fs.readFileSync(path.join(dir, 'screenshot-captions.txt'), 'utf8').trim().split('\n');
  check(caps.every((c) => c.length <= 200), `${lang}/screenshot-captions.txt: each caption ≤ 200 characters`);
}
const notes = path.join(LISTING, 'notes-for-certification.txt');
if (fs.existsSync(notes)) check(fs.readFileSync(notes, 'utf8').length <= 2000, 'notes for certification ≤ 2000 characters');
const mainJs = fs.readFileSync(path.join(ROOT, 'src', 'main', 'main.js'), 'utf8');
const url = (mainJs.match(/PRIVACY_URL = '([^']+)'/) || [])[1];
check(url && fs.readFileSync(path.join(LISTING, 'partner-center-properties.md'), 'utf8').includes(url), `in-app privacy URL (${url}) matches the Partner Center answer`);

console.log('Screenshots and promotional images');
for (const lang of ['en', 'ar']) {
  const dir = path.join(ASSETS, 'Screenshots', lang);
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.png')) : [];
  check(files.length >= 1 && files.length <= 10, `${lang}: ${files.length} screenshots (1–10)`);
  for (const f of files) {
    const s = pngSize(path.join(dir, f));
    check(s && s.w >= 1366 && s.h >= 768 && s.w <= 3840 && s.h <= 2160 && s.bytes < 50 * 1048576, `${lang}/${f} ${s && `${s.w}×${s.h}`}`);
  }
}
const PROMO = {
  'store-app-tile-icon-300x300.png': [300, 300], 'poster-art-1440x2160-en.png': [1440, 2160], 'poster-art-1440x2160-ar.png': [1440, 2160],
  'box-art-2160x2160-en.png': [2160, 2160], 'box-art-2160x2160-ar.png': [2160, 2160], 'super-hero-art-3840x2160.png': [3840, 2160],
};
for (const [f, [w, h]] of Object.entries(PROMO)) {
  const p = path.join(ASSETS, 'Promotional', f);
  const s = fs.existsSync(p) && pngSize(p);
  check(s && s.w === w && s.h === h && s.bytes < 50 * 1048576, `Promotional/${f} ${w}×${h}`);
}
const hero = path.join(ASSETS, 'Promotional', 'super-hero-art-3840x2160.png');
if (fs.existsSync(hero)) check(!pngSize(hero).alpha, 'super hero art has no transparency');

console.log(`\n${fails ? 'FAILED' : 'PASSED'}: ${fails} failure(s), ${warns} warning(s)`);
process.exit(fails ? 1 : 0);
