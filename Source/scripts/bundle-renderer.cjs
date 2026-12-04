'use strict';

const path = require('node:path');
const { build } = require('esbuild');

module.exports = async function bundleRenderer() {
  const appDir = path.resolve(__dirname, '..');
  await build({
    absWorkingDir: appDir,
    entryPoints: ['src/renderer/js/app.js'],
    outfile: path.join(appDir, 'dist', 'bundled-renderer', 'app.js'),
    bundle: true,
    platform: 'browser',
    format: 'esm',
    target: 'es2022',
  });
};
