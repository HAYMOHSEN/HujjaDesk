'use strict';
// Copies the IBM Plex Sans Arabic subsets the app uses (Arabic + Latin, 400–700) and the OFL licence.
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', 'node_modules', '@fontsource', 'ibm-plex-sans-arabic');
const dst = path.join(__dirname, '..', 'src', 'renderer', 'fonts');
fs.mkdirSync(dst, { recursive: true });
const RANGES = {
  arabic: 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
};
let css = '/* IBM Plex Sans Arabic — SIL Open Font License 1.1 (see OFL.txt) */\n';
for (const subset of ['arabic', 'latin']) {
  for (const w of [400, 500, 600, 700]) {
    const f = `ibm-plex-sans-arabic-${subset}-${w}-normal.woff2`;
    fs.copyFileSync(path.join(src, 'files', f), path.join(dst, f));
    css += `@font-face{font-family:'Plex';font-style:normal;font-display:swap;font-weight:${w};src:url('${f}') format('woff2');unicode-range:${RANGES[subset]};}\n`;
  }
}
fs.writeFileSync(path.join(dst, 'fonts.css'), css);
fs.copyFileSync(path.join(src, 'LICENSE'), path.join(dst, 'OFL.txt'));
fs.writeFileSync(path.join(dst, 'ranges.json'), JSON.stringify(RANGES));
console.log('fonts copied to', dst);
