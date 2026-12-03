'use strict';
/**
 * HujjaDesk — main process.
 * Security model: sandboxed, context-isolated renderer served from a custom app:// scheme,
 * no Node in the renderer, all network requests blocked, permission requests denied,
 * documents parsed in a separate short-lived utility process with a memory cap and timeout.
 */
const {
  app, BrowserWindow, ipcMain, dialog, shell, protocol, session: electronSession, nativeTheme, Menu, utilityProcess, screen, clipboard,
} = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const log = require('./logger');
const { Store, atomicWrite } = require('./store');
const sessions = require('./sessions');
const { buildReportHtml } = require('../core/report-html');
const { PERSONAS, PERSONA_ORDER, PILLARS } = require('../core/engine/rules');
const { SUPPORTED, LEGACY, LIMITS, extOf } = require('../core/extract');

const APP_ID = 'com.jotech.hujjadesk';
const PRIVACY_URL = 'https://getjotech.com/hujjadesk/privacy';
const EXTERNAL = {
  privacy: PRIVACY_URL,
  website: 'https://getjotech.com',
  support: 'mailto:haymohsen@gmail.com?subject=HujjaDesk%20support',
};
const ANALYSIS_TIMEOUT_MS = process.env.HUJJA_TEST === '1' && Number(process.env.HUJJA_TEST_TIMEOUT_MS) > 0 ? Number(process.env.HUJJA_TEST_TIMEOUT_MS) : 120000;
const RENDERER_DIR = path.join(__dirname, '..', 'renderer');
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; media-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

// Test hooks: an isolated profile directory and scripted dialogs (used only by the automated tests).
if (process.env.HUJJA_USER_DATA) app.setPath('userData', process.env.HUJJA_USER_DATA);
const TEST_MODE = process.env.HUJJA_TEST === '1';

let win = null;
let store = null;
let currentJob = null;
const exportedPaths = new Set();
let crashDialogShown = false;

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: false, corsEnabled: false } },
]);

if (!TEST_MODE && !app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
}

app.setAppUserModelId(APP_ID);

process.on('uncaughtException', (err) => {
  log.error('uncaughtException', err);
  if (!crashDialogShown && app.isReady()) {
    crashDialogShown = true;
    dialog.showErrorBox('HujjaDesk', 'Something went wrong in HujjaDesk. Your saved reviews are safe. If this keeps happening, open Settings › Diagnostics and send the log to support.');
  }
});
process.on('unhandledRejection', (err) => log.error('unhandledRejection', err));

/* ------------------------------------------------------------------ helpers */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8',
};

function registerAppProtocol() {
  protocol.handle('app', async (request) => {
    try {
      const url = new URL(request.url);
      if (url.host !== 'hujja') return new Response('Not found', { status: 404 });
      let rel = decodeURIComponent(url.pathname);
      if (rel === '/' || rel === '') rel = '/index.html';
      const file = path.normalize(path.join(RENDERER_DIR, rel));
      if (!file.startsWith(RENDERER_DIR + path.sep)) return new Response('Forbidden', { status: 403 });
      const data = await fs.promises.readFile(file);
      const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
      return new Response(data, {
        status: 200,
        headers: { 'content-type': type, 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' },
      });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}

function hardenSession() {
  const ses = electronSession.defaultSession;
  // Only "write text to the clipboard" (Copy question) is allowed; everything else is refused.
  ses.setPermissionRequestHandler((_wc, perm, cb) => cb(perm === 'clipboard-sanitized-write'));
  ses.setPermissionCheckHandler((_wc, perm) => perm === 'clipboard-sanitized-write');
  // HujjaDesk works fully offline: refuse any network request from web content.
  ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*', 'ftp://*/*'] }, (details, cb) => {
    log.warn('blocked network request', { scheme: details.url.split(':')[0] });
    cb({ cancel: true });
  });
}

app.on('web-contents-created', (_e, contents) => {
  contents.on('will-navigate', (ev, url) => {
    if (!url.startsWith('app://hujja/')) ev.preventDefault();
  });
  contents.on('will-redirect', (ev, url) => {
    if (!url.startsWith('app://hujja/') && !url.startsWith('file://')) ev.preventDefault();
  });
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-attach-webview', (ev) => ev.preventDefault());
});

function windowStateFile() { return path.join(app.getPath('userData'), 'window.json'); }
function loadWindowState() {
  try {
    const s = JSON.parse(fs.readFileSync(windowStateFile(), 'utf8'));
    if (![s.width, s.height].every((n) => Number.isFinite(n) && n >= 600 && n <= 10000)) return null;
    if (Number.isFinite(s.x) && Number.isFinite(s.y)) {
      const area = screen.getDisplayMatching({ x: s.x, y: s.y, width: s.width, height: s.height }).workArea;
      const visible = s.x < area.x + area.width - 80 && s.x + s.width > area.x + 80 && s.y >= area.y - 10 && s.y < area.y + area.height - 60;
      if (!visible) { delete s.x; delete s.y; }
    }
    return s;
  } catch {
    return null;
  }
}
function saveWindowState() {
  if (!win || win.isDestroyed()) return;
  try {
    const b = win.getNormalBounds();
    fs.writeFileSync(windowStateFile(), JSON.stringify({ ...b, maximized: win.isMaximized() }));
  } catch (e) {
    log.warn('window state not saved', e);
  }
}

function themeBackground() {
  return nativeTheme.shouldUseDarkColors ? '#0f1115' : '#f6f5f2';
}

function createWindow() {
  const st = loadWindowState() || {};
  win = new BrowserWindow({
    width: st.width || 1320,
    height: st.height || 840,
    x: st.x,
    y: st.y,
    minWidth: 900,
    minHeight: 620,
    show: false,
    title: 'HujjaDesk',
    backgroundColor: themeBackground(),
    icon: path.join(__dirname, '..', 'renderer', 'img', 'icon-256.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: process.platform === 'win32', // Windows' own spell checker; never download dictionaries
      devTools: !app.isPackaged || TEST_MODE,
    },
  });
  if (st.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', saveWindowState);
  win.on('closed', () => { win = null; });
  win.webContents.on('render-process-gone', (_e, details) => {
    log.error('renderer gone', details);
    if (details.reason !== 'clean-exit' && win && !win.isDestroyed()) {
      dialog.showMessageBox(win, {
        type: 'error', title: 'HujjaDesk', message: 'The HujjaDesk window stopped unexpectedly.',
        detail: 'Your reviews and notes are saved. The window will reload now.', buttons: ['Reload'],
      }).then(() => { if (win && !win.isDestroyed()) win.reload(); });
    }
  });
  win.webContents.on('unresponsive', () => log.warn('renderer unresponsive'));
  win.loadURL('app://hujja/index.html');
}

function sendToUi(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

/* --------------------------------------------------------------- validation */
const isStr = (v, max = 4096) => typeof v === 'string' && v.length > 0 && v.length <= max;
function cleanOptions(o = {}, fallback) {
  const s = fallback;
  return {
    persona: PERSONAS[o.persona] ? o.persona : s.persona,
    lang: ['auto', 'en', 'ar'].includes(o.lang) ? o.lang : s.questionLang,
    maxQuestions: [10, 20, 30, 50].includes(o.maxQuestions) ? o.maxQuestions : s.maxQuestions,
    includeNotes: typeof o.includeNotes === 'boolean' ? o.includeNotes : s.includeNotes,
  };
}

async function inspectFile(p) {
  if (!isStr(p, 32767) || !path.isAbsolute(p)) return { error: { code: 'not_found' } };
  const ext = extOf(p);
  if (LEGACY.includes(ext)) return { error: { code: 'legacy_format', ext } };
  if (!SUPPORTED.includes(ext)) return { error: { code: 'unsupported', ext } };
  try {
    const st = await fs.promises.stat(p);
    if (!st.isFile()) return { error: { code: 'unsupported' } };
    if (st.size === 0) return { error: { code: 'empty' } };
    if (st.size > LIMITS[ext]) return { error: { code: 'too_large', limit: LIMITS[ext] } };
    return { file: { path: p, name: path.basename(p), ext, size: st.size } };
  } catch {
    return { error: { code: 'not_found' } };
  }
}

/* ---------------------------------------------------------- analysis worker */
function runWorker(payload) {
  if (currentJob) {
    try { currentJob.child.kill(); } catch { /* ignore */ }
    currentJob = null;
  }
  return new Promise((resolve) => {
    const started = Date.now();
    const child = utilityProcess.fork(path.join(__dirname, '..', 'worker', 'analysis-worker.js'), [], {
      serviceName: 'HujjaDesk document reader',
      execArgv: ['--max-old-space-size=1536'],
      stdio: 'ignore',
    });
    let settled = false;
    const job = { child, cancelled: false };
    currentJob = job;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (currentJob === job) currentJob = null;
      try { child.kill(); } catch { /* already gone */ }
      log.info('analysis finished', { ms: Date.now() - started, ok: !!res.result, code: res.error && res.error.code });
      resolve(res);
    };
    const timer = setTimeout(() => finish({ error: { code: 'timeout' } }), ANALYSIS_TIMEOUT_MS);
    child.on('message', (m) => {
      if (!m || typeof m !== 'object') return;
      if (m.type === 'progress') sendToUi('analysis:progress', m.stage);
      else if (m.type === 'done') finish({ result: m.result });
      else if (m.type === 'error') {
        if (m.code === 'internal' || m.code === 'corrupt') log.warn('reader error', { code: m.code, detail: String(m.detail || '').slice(0, 200) });
        finish({ error: { code: m.code || 'internal' } });
      }
    });
    child.on('exit', (code) => {
      if (job.cancelled) finish({ error: { code: 'cancelled' } });
      else finish({ error: { code: code === 0 ? 'internal' : 'crashed' } });
    });
    child.on('spawn', () => child.postMessage(payload));
  });
}

/* ------------------------------------------------------------------- export */
let fontCache = null;
function reportFonts() {
  if (fontCache) return fontCache;
  const dir = path.join(RENDERER_DIR, 'fonts');
  const ranges = JSON.parse(fs.readFileSync(path.join(dir, 'ranges.json'), 'utf8'));
  fontCache = [];
  for (const subset of ['arabic', 'latin']) {
    for (const weight of [400, 700]) {
      const f = path.join(dir, `ibm-plex-sans-arabic-${subset}-${weight}-normal.woff2`);
      fontCache.push({ weight, range: ranges[subset], b64: fs.readFileSync(f).toString('base64') });
    }
  }
  return fontCache;
}

async function htmlToPdf(html) {
  const tmp = path.join(app.getPath('temp'), `hujjadesk-${crypto.randomBytes(6).toString('hex')}.html`);
  await fs.promises.writeFile(tmp, html, 'utf8');
  const pw = new BrowserWindow({
    show: false, width: 900, height: 1200,
    webPreferences: { javascript: false, sandbox: true, contextIsolation: true, nodeIntegration: false, devTools: false },
  });
  try {
    await pw.loadFile(tmp);
    return await pw.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true, pageSize: 'A4' });
  } finally {
    pw.destroy();
    fs.promises.rm(tmp, { force: true }).catch(() => {});
  }
}

function safeFileBase(name) {
  const base = String(name || 'HujjaDesk').replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\u0000-\u001F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return base || 'HujjaDesk';
}

/* ---------------------------------------------------------------------- IPC */
function arabicUI() {
  return (store.settings.uiLang || app.getPreferredSystemLanguages()[0] || app.getLocale()).toLowerCase().startsWith('ar');
}

function registerIpc() {
  const handle = (ch, fn) => ipcMain.handle(ch, async (e, ...args) => {
    if (!win || e.sender !== win.webContents) return { error: { code: 'forbidden' } };
    try {
      return await fn(...args);
    } catch (err) {
      log.error(`ipc ${ch}`, err);
      return { error: { code: (err && err.code) || 'internal' } };
    }
  });

  handle('app:init', async () => ({
    settings: store.settings,
    version: app.getVersion(),
    systemLang: (app.getPreferredSystemLanguages()[0] || app.getLocale() || 'en').toLowerCase(),
    personas: PERSONA_ORDER.map((id) => ({ id, ...PERSONAS[id], pillars: PILLARS[id].map((p) => ({ id: p.id, name: p.name })) })),
    sessions: store.list(),
    formats: SUPPORTED,
    privacyUrl: PRIVACY_URL,
    dataDir: app.getPath('userData'),
    isPackaged: app.isPackaged,
  }));

  handle('file:pick', async () => {
    if (TEST_MODE && process.env.HUJJA_TEST_PICK) return inspectFile(process.env.HUJJA_TEST_PICK);
    const r = await dialog.showOpenDialog(win, {
      title: arabicUI() ? 'اختر عرضاً تقديمياً أو رسالة أو مقترحاً' : 'Choose a presentation, thesis or proposal',
      properties: ['openFile'],
      filters: [
        { name: arabicUI() ? 'المستندات' : 'Documents', extensions: SUPPORTED },
        { name: 'PowerPoint', extensions: ['pptx'] },
        { name: 'Word', extensions: ['docx'] },
        { name: 'PDF', extensions: ['pdf'] },
        { name: 'OpenDocument', extensions: ['odp', 'odt'] },
        { name: arabicUI() ? 'نص' : 'Text', extensions: ['txt', 'md'] },
      ],
    });
    if (r.canceled || !r.filePaths.length) return { canceled: true };
    return inspectFile(r.filePaths[0]);
  });

  handle('file:inspect', async (p) => inspectFile(p));

  // Bundled fictional sample decks, so a first-time user (or a Store tester) can try the app at once.
  handle('file:sample', async (lang) => {
    const name = lang === 'ar' ? 'عينة - رسالة ماجستير في الشبكات الصغيرة.pptx' : 'Sample - Campus Microgrid Thesis Defense.pptx';
    const dir = app.isPackaged ? path.join(process.resourcesPath, 'samples') : path.join(__dirname, '..', '..', 'samples');
    return inspectFile(path.join(dir, name));
  });

  handle('analysis:run', async (opts) => {
    const info = await inspectFile(opts && opts.path);
    if (info.error) return info;
    const o = cleanOptions(opts, store.settings);
    const res = await runWorker({ filePath: info.file.path, docName: info.file.name, ...o });
    if (res.error) return res;
    const s = sessions.createSession({ file: info.file, job: res.result, ...o });
    await store.saveSession(s);
    return { session: s };
  });

  handle('analysis:switchPanel', async (opts) => {
    const base = store.get(opts && opts.sessionId);
    if (!base) return { error: { code: 'not_found' } };
    const o = cleanOptions({ ...opts, maxQuestions: opts.maxQuestions || base.maxQuestions, includeNotes: base.includeNotes }, store.settings);
    const res = await runWorker({ sections: base.sections, docName: base.file.name, docType: base.docType, meta: base.meta, truncated: base.truncated, ...o });
    if (res.error) return res;
    const s = sessions.createSession({ file: base.file, job: res.result, ...o });
    await store.saveSession(s);
    return { session: s };
  });

  handle('analysis:recheck', async (opts) => {
    const base = store.get(opts && opts.sessionId);
    if (!base) return { error: { code: 'not_found' } };
    let filePath = base.file.path;
    if (opts && isStr(opts.path, 32767)) filePath = opts.path; // user located the moved file
    const info = await inspectFile(filePath);
    if (info.error) return info;
    const res = await runWorker({
      filePath: info.file.path, docName: info.file.name, persona: base.persona, lang: base.questionLang || 'auto', maxQuestions: base.maxQuestions, includeNotes: base.includeNotes,
    });
    if (res.error) return res;
    const merged = sessions.mergeRecheck(base, res.result);
    merged.session.file = { ...base.file, path: info.file.path, size: info.file.size, name: info.file.name };
    await store.saveSession(merged.session);
    return merged;
  });

  handle('analysis:cancel', async () => {
    if (currentJob) {
      currentJob.cancelled = true;
      try { currentJob.child.kill(); } catch { /* ignore */ }
    }
    return { ok: true };
  });

  handle('session:list', async () => ({ sessions: store.list() }));
  handle('session:get', async (id) => {
    const s = store.get(id);
    return s ? { session: s } : { error: { code: 'not_found' } };
  });
  handle('session:delete', async (id) => ({ ok: await store.deleteSession(id), sessions: store.list() }));
  handle('session:deleteAll', async () => { await store.deleteAll(); return { ok: true, sessions: [] }; });

  handle('session:updateQuestion', async (sessionId, qid, patch) => {
    const s = store.get(sessionId);
    if (!s || !isStr(qid, 64)) return { error: { code: 'not_found' } };
    const q = sessions.updateQuestion(s, qid, patch || {});
    if (!q) return { error: { code: 'not_found' } };
    await store.saveSession(s);
    return { question: q, summary: Store.summary(s) };
  });
  handle('session:addQuestion', async (sessionId, data) => {
    const s = store.get(sessionId);
    if (!s) return { error: { code: 'not_found' } };
    const q = sessions.addQuestion(s, data || {});
    if (!q) return { error: { code: 'invalid' } };
    await store.saveSession(s);
    return { question: q, session: s };
  });
  handle('session:deleteQuestion', async (sessionId, qid) => {
    const s = store.get(sessionId);
    if (!s) return { error: { code: 'not_found' } };
    const ok = sessions.deleteQuestion(s, qid);
    if (ok) await store.saveSession(s);
    return { ok, session: s };
  });

  handle('settings:set', async (patch) => {
    const before = store.settings.theme;
    const next = await store.setSettings(patch || {});
    if (next.theme !== before) nativeTheme.themeSource = next.theme;
    return { settings: next, sessions: store.list() };
  });

  handle('export:run', async (opts) => {
    const s = store.get(opts && opts.sessionId);
    if (!s) return { error: { code: 'not_found' } };
    const format = opts.format === 'html' ? 'html' : 'pdf';
    const suffix = s.lang === 'ar' ? ' - دليل المناقشة' : ' - Defense kit';
    const defaultName = `${safeFileBase(s.file.name)}${suffix}.${format}`;
    let target;
    if (TEST_MODE && process.env.HUJJA_TEST_EXPORT_DIR) {
      target = path.join(process.env.HUJJA_TEST_EXPORT_DIR, defaultName);
    } else {
      const r = await dialog.showSaveDialog(win, {
        title: arabicUI() ? 'تصدير دليل المناقشة' : 'Export defense kit',
        defaultPath: path.join(app.getPath('documents'), defaultName),
        filters: format === 'pdf' ? [{ name: 'PDF', extensions: ['pdf'] }] : [{ name: arabicUI() ? 'صفحة ويب' : 'Web page', extensions: ['html'] }],
      });
      if (r.canceled || !r.filePath) return { canceled: true };
      target = r.filePath;
    }
    const html = buildReportHtml(s, {
      includeNotes: opts.includeNotes !== false, includeFigures: opts.includeFigures !== false, includeDismissed: !!opts.includeDismissed,
      version: app.getVersion(), fonts: reportFonts(),
    });
    if (format === 'html') {
      await atomicWrite(target, html, { backup: false });
    } else {
      const pdf = await htmlToPdf(html);
      await atomicWrite(target, pdf, { backup: false });
    }
    exportedPaths.add(target);
    log.info('exported', { format });
    return { path: target, name: path.basename(target) };
  });

  handle('export:reveal', async (p) => {
    if (!exportedPaths.has(p)) return { error: { code: 'forbidden' } };
    shell.showItemInFolder(p);
    return { ok: true };
  });

  handle('shell:open', async (key) => {
    const url = EXTERNAL[key];
    if (!url) return { error: { code: 'forbidden' } };
    await shell.openExternal(url);
    return { ok: true };
  });

  handle('diag:openLogs', async () => {
    const dir = log.dir();
    if (dir) await shell.openPath(dir);
    return { ok: !!dir };
  });
  handle('diag:info', async () => {
    const info = [
      `HujjaDesk ${app.getVersion()}`,
      `Electron ${process.versions.electron} · Chromium ${process.versions.chrome} · Node ${process.versions.node}`,
      `OS ${process.platform} ${process.getSystemVersion()} ${process.arch}`,
      `Packaged: ${app.isPackaged}`,
      `Locale: ${app.getLocale()} · Preferred: ${app.getPreferredSystemLanguages().join(', ')}`,
      `Reviews stored: ${store.list().length} · History on: ${store.settings.keepHistory}`,
    ].join('\n');
    clipboard.writeText(info);
    return { text: info };
  });
}

/* ------------------------------------------------------------------ startup */
app.whenReady().then(() => {
  log.init(path.join(app.getPath('userData'), 'logs'));
  log.info('start', { version: app.getVersion(), electron: process.versions.electron, packaged: app.isPackaged });
  store = new Store(app.getPath('userData'), log);
  nativeTheme.themeSource = store.settings.theme;
  Menu.setApplicationMenu(null);
  registerAppProtocol();
  hardenSession();
  registerIpc();
  createWindow();
  nativeTheme.on('updated', () => { if (win && !win.isDestroyed()) win.setBackgroundColor(themeBackground()); });
}).catch((e) => {
  log.error('startup failed', e);
  dialog.showErrorBox('HujjaDesk', 'HujjaDesk could not start. Please restart your computer and try again.');
  app.quit();
});

app.on('window-all-closed', () => {
  if (currentJob) { try { currentJob.child.kill(); } catch { /* ignore */ } }
  app.quit();
});
app.on('activate', () => { if (!win && app.isReady()) createWindow(); });
