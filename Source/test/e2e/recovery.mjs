import { _electron as electron } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hujja-recovery-'));
const executablePath = path.resolve(process.argv[2]);
const env = { ...process.env, HUJJA_TEST: '1', HUJJA_USER_DATA: profile };
fs.writeFileSync(path.join(profile, 'settings.json'), JSON.stringify({ uiLang: 'en', onboardingDone: true }));
const answer = 'Restored after interruption — مراجعة محفوظة';
let app;
try {
  app = await electron.launch({ executablePath, env });
  let page = await app.firstWindow();
  await page.click('#try-sample');
  await page.click('#start');
  await page.fill('#answer', answer);
  await page.waitForSelector('.saved.on');
  const child = app.process();
  const exited = once(child, 'exit', { signal: AbortSignal.timeout(15000) });
  if (process.platform === 'win32') {
    // A short-lived helper can exit during taskkill's tree traversal. Verify the main process exit below.
    const result = spawnSync(path.join(process.env.SystemRoot, 'System32', 'taskkill.exe'), ['/PID', String(child.pid), '/T', '/F']);
    if (result.error) throw result.error;
  } else {
    assert.ok(child.kill(), 'terminate the isolated test instance');
  }
  await exited;
  app = await electron.launch({ executablePath, env });
  page = await app.firstWindow();
  await page.click('[data-view="history"]');
  await page.click('.list-row');
  assert.equal(await page.inputValue('#answer'), answer);
  console.log('PASS saved English/Arabic answer reopened after abrupt main-process termination');
} finally {
  if (app?.process().exitCode === null && !app.process().killed) await app.close();
  await fs.promises.rm(profile, { recursive: true, force: true, maxRetries: 12, retryDelay: 250 });
}
