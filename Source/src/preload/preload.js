'use strict';
/** The only bridge between the window and the app: a fixed, minimal API. */
const { contextBridge, ipcRenderer, webUtils } = require('electron');

const invoke = (ch, ...args) => ipcRenderer.invoke(ch, ...args);

contextBridge.exposeInMainWorld('hujja', {
  init: () => invoke('app:init'),
  pickFile: () => invoke('file:pick'),
  sampleFile: (lang) => invoke('file:sample', lang),
  /** Drag-and-drop: resolve the real path of a dropped File, then let the main process validate it. */
  inspectDropped: (file) => {
    let p = '';
    try { p = webUtils.getPathForFile(file); } catch { p = ''; }
    return invoke('file:inspect', p);
  },
  analyze: (opts) => invoke('analysis:run', opts),
  switchPanel: (opts) => invoke('analysis:switchPanel', opts),
  recheck: (opts) => invoke('analysis:recheck', opts),
  cancel: () => invoke('analysis:cancel'),
  onProgress: (fn) => {
    const h = (_e, stage) => fn(stage);
    ipcRenderer.on('analysis:progress', h);
    return () => ipcRenderer.removeListener('analysis:progress', h);
  },
  listSessions: () => invoke('session:list'),
  getSession: (id) => invoke('session:get', id),
  deleteSession: (id) => invoke('session:delete', id),
  deleteAllSessions: () => invoke('session:deleteAll'),
  updateQuestion: (sid, qid, patch) => invoke('session:updateQuestion', sid, qid, patch),
  addQuestion: (sid, data) => invoke('session:addQuestion', sid, data),
  deleteQuestion: (sid, qid) => invoke('session:deleteQuestion', sid, qid),
  setSettings: (patch) => invoke('settings:set', patch),
  exportKit: (opts) => invoke('export:run', opts),
  revealExport: (p) => invoke('export:reveal', p),
  openExternal: (key) => invoke('shell:open', key),
  openLogs: () => invoke('diag:openLogs'),
  diagnostics: () => invoke('diag:info'),
});
