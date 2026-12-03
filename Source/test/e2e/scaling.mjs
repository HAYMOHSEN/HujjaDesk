import { _electron as electron } from 'playwright';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const executablePath = path.resolve(process.argv[2]);
for (const factor of [1, 1.25, 1.5, 2]) {
  for (const lang of ['en', 'ar']) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hujja-layout-'));
    fs.writeFileSync(path.join(profile, 'settings.json'), JSON.stringify({ uiLang: lang, onboardingDone: true }));
    const app = await electron.launch({ executablePath, args: [`--force-device-scale-factor=${factor}`],
      env: { ...process.env, HUJJA_TEST: '1', HUJJA_USER_DATA: profile } });
    try {
      const page = await app.firstWindow();
      await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(900, 620));
      await page.click('#try-sample');
      await page.click('#start');
      await page.waitForSelector('.detail');
      assert.equal(await page.locator('html').getAttribute('dir'), lang === 'ar' ? 'rtl' : 'ltr');
      for (const view of ['review', 'rehearse', 'history', 'settings', 'help', 'home']) {
        await page.click(`[data-view="${view}"]`);
        const overflow = await page.locator('main').evaluate(el => el.scrollWidth - el.clientWidth);
        assert.ok(overflow <= 1, `${lang} ${factor} ${view}: horizontal overflow ${overflow}px`);
        if (view === 'settings') {
          for (const control of await page.locator('.settings select,.settings input').all()) {
            assert.ok(await control.getAttribute('aria-label'), 'settings control has a name');
          }
        }
      }
      console.log(`PASS ${lang} at ${factor * 100}% requested scale, devicePixelRatio ${await page.evaluate(() => devicePixelRatio)}`);
    } finally {
      await app.close();
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}
