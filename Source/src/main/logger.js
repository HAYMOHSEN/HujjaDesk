'use strict';
/** Small rotating diagnostic log. Never records document contents or file names. */
const fs = require('fs');
const path = require('path');

const MAX_BYTES = 1024 * 1024;
let logFile = null;

function init(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    logFile = path.join(dir, 'hujjadesk.log');
    if (fs.existsSync(logFile) && fs.statSync(logFile).size > MAX_BYTES) {
      const old = `${logFile}.1`;
      try { fs.rmSync(old, { force: true }); } catch { /* ignore */ }
      fs.renameSync(logFile, old);
    }
  } catch {
    logFile = null;
  }
}

function write(level, msg, extra) {
  const line = `${new Date().toISOString()} ${level.padEnd(5)} ${msg}${extra ? ` ${safe(extra)}` : ''}\n`;
  if (process.env.HUJJA_DEBUG) process.stdout.write(line);
  if (!logFile) return;
  try { fs.appendFileSync(logFile, line); } catch { /* disk full / read-only: ignore */ }
}

function safe(x) {
  try {
    if (x instanceof Error) return `${x.name}: ${x.message}`.slice(0, 500);
    return JSON.stringify(x).slice(0, 500);
  } catch {
    return String(x).slice(0, 500);
  }
}

module.exports = {
  init,
  info: (m, e) => write('INFO', m, e),
  warn: (m, e) => write('WARN', m, e),
  error: (m, e) => write('ERROR', m, e),
  dir: () => (logFile ? path.dirname(logFile) : null),
  file: () => logFile,
};
