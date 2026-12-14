// Optional local check. Supply Playwright and a Chromium executable as for browser-smoke.cjs.
const { chromium } = require('playwright');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { mkdirSync } = require('node:fs');
const assert = require('node:assert/strict');
(async () => {
  const [dir, shots] = process.argv.slice(2);
  if (shots) mkdirSync(shots);
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    chromiumSandbox: true,
    args: [
      '--disable-background-networking',
      '--disable-sync',
      '--no-default-browser-check',
      '--no-first-run'
    ]
  });
  try {
    const p = await b.newPage({
      offline: true,
      locale: 'en-US',
      viewport: { width: 1440, height: 950 }
    });
    p.setDefaultTimeout(4000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text());
    });
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    const base = pathToFileURL(resolve(dir, 'index.html')).href;
    await p.goto(base);
    await p.evaluate(() => document.fonts.ready);
    assert.deepEqual(errors, []);
    const text = (sel) => p.locator(sel).innerText();
    const version = () => text('#record .line strong');
    const snapshot = async (name) => {
      if (!shots) return;
      await p.mouse.move(0, 0);
      await p.evaluate(() => {
        document.activeElement?.blur();
        window.scrollTo(0, 0);
      });
      await p.screenshot({ path: join(shots, name + '.png'), fullPage: true });
    };
    assert.equal(await version(), '7.1.2');
    assert.equal(await p.locator('#grid button').count(), 60);
    assert.equal(await p.locator('#grid .ok').count(), 51);
    assert.equal(await text('#correct'), '58');
    await snapshot('en');
    await p.click('#arms button:last-child');
    assert.equal(await version(), '7.1.2');
    assert.equal(await text('#correct'), '60');
    assert.equal(await text('#supported'), '13');
    assert.equal(await p.locator('#grid .part').count(), 47);
    for (const w of [1440, 1280, 1101, 1024, 840, 768, 575, 430, 390, 360, 320]) {
      await p.setViewportSize({ width: w, height: 900 });
      for (let i = 0; i < 2; i++) {
        await p.click('#lang');
        assert.equal(await p.locator('html').getAttribute('lang'), i ? 'en' : 'es');
        assert.ok(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          'overflow ' + w
        );
        if (w === 1440 && !i) await snapshot('es');
        if (w === 390) await snapshot(i ? 'mobile' : 'movil');
      }
    }
    await p.click('#arms button:first-child');
    await p.click('#grid button.miss >> nth=0');
    assert.equal(await text('#record .bad'), 'Incorrect value');
    await p.keyboard.press('ArrowRight');
    const active = () => p.locator('#grid [aria-pressed=true]').getAttribute('aria-label');
    const saved = await active();
    await p.click('#next');
    assert.notEqual(saved, await active());
    await p.click('#prev');
    assert.equal(saved, await active());
    await p.click('summary');
    assert.match(await text('#record pre'), /citations/);
    await p.goto(base + '?lang=es');
    assert.equal(await p.locator('html').getAttribute('lang'), 'es');
    assert.match(await text('#record'), /Citas equivocadas/);
    await p.goto(pathToFileURL(resolve(dir, 'lab', 'index.html')).href);
    assert.equal(await p.locator('.square').count(), 360);
    await p.goto(pathToFileURL(resolve(dir, 'examples', 'index.html')).href);
    assert.equal(await p.locator('.agent').count(), 8);
    assert.deepEqual(errors, []);
    console.log(
      'Verified both languages at 11 widths, field scores, keyboard navigation, source inspection and both demo reports.'
    );
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
