'use strict';
const path = require('path');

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

function extOf(p) {
  return path.extname(String(p || '')).slice(1).toLowerCase();
}

module.exports = { SUPPORTED, LEGACY, LIMITS, extOf };
