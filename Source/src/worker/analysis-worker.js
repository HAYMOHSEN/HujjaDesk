'use strict';
/**
 * Runs in an Electron utility process: a separate, short-lived process with a memory cap,
 * so a hostile or enormous document can never freeze or crash the window.
 */
const { runJob } = require('../core/job');

const port = process.parentPort;

port.once('message', async (e) => {
  const msg = e.data || {};
  try {
    const result = await runJob(msg, (stage) => port.postMessage({ type: 'progress', stage }));
    port.postMessage({ type: 'done', result });
  } catch (err) {
    port.postMessage({ type: 'error', code: (err && err.code) || 'internal', detail: String((err && err.message) || err).slice(0, 300) });
  } finally {
    setTimeout(() => process.exit(0), 50);
  }
});
