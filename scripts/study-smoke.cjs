// Optional maintainer smoke test. Playwright and a browser are supplied separately.
const { chromium } = require('playwright');
const { join, resolve } = require('node:path');
const { pathToFileURL, fileURLToPath } = require('node:url');
const { existsSync, readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
async function main() {
  const [site, dest] = process.argv.slice(2);
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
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
    const page = await browser.newPage({
      offline: true,
      colorScheme: 'light',
      viewport: { width: 1360, height: 840 }
    });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    const go = async (sub) => {
      await page.goto(pathToFileURL(resolve(site, sub, 'index.html')).href);
      await page.evaluate(() => document.fonts.ready);
    };
    const resize = async (width) => {
      await page.setViewportSize({ width, height: 840 });
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      );
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(over < 2, 'Overflow ' + over + ' at ' + width + ' on ' + page.url());
    };
    const snap = async (name) => {
      if (!dest) return;
      await page.evaluate(() => {
        document.activeElement?.blur();
        window.scrollTo(0, 0);
      });
      await page.mouse.move(1, 1);
      await page.screenshot({ path: join(dest, name + '.png'), animations: 'disabled' });
    };
    const click = (op) =>
      page
        .locator('[data-do="' + op + '"]')
        .first()
        .click();
    await go('');
    const links = await page.locator('a').evaluateAll((as) => as.map((a) => a.href));
    for (const href of links) assert.ok(existsSync(fileURLToPath(href)), href);
    await snap('inicio');
    await resize(390);
    await snap('inicio-movil');
    await resize(1360);
    await go('demo');
    await snap('jerarquia');
    await click('theme');
    await snap('jerarquia-clara');
    await click('theme');
    await page.locator('.handoff [data-id="Sentinel"]').first().click();
    assert.equal(await page.locator('aside h3').textContent(), 'Sentinel');
    await page.locator('.playback .walk').last().click();
    assert.equal(await page.locator('aside h3').textContent(), 'Logic');
    await go('receipts');
    await page.locator('.agent[data-id="Evidence"]').click();
    assert.ok((await page.locator('.inspect').textContent()).includes('combinación'));
    await click('before');
    await page.locator('.agent[data-id="Evidence"]').click();
    assert.ok((await page.locator('.inspect').textContent()).includes('A, F'));
    let pages = 0;
    for (const id of [
      'quota',
      'release',
      'handoff',
      'meter',
      'positive',
      'negative',
      'tie',
      'noise',
      'format'
    ]) {
      await go(id);
      assert.deepEqual(errors, [], 'Render ' + id + ' ' + errors.join(', '));
      const data = await page.evaluate(() => JSON.parse(document.querySelector('#data').textContent));
      const s = data[0].study;
      assert.equal(await page.locator('button.roundLine').count(), s.rounds.length);
      assert.equal(await page.locator('.arm').count(), 3);
      if (id === 'release') await snap('ensayo');
      if (id === 'positive') await snap('control');
      for (const width of [320, 390, 768, 900, 1024, 1360]) {
        await resize(width);
        if (width === 390 && id === 'release') await snap('ensayo-movil');
        pages++;
      }
      await click('openRound');
      await click('repeat');
      assert.equal(
        await page.locator('h2 .dot').getAttribute('class'),
        'dot ' + data[0].repeat[0].status
      );
      await page.selectOption('#suite', '3');
      await click('changes');
      await click('speed');
      await click('flow');
      await click('study');
      await click('lang');
      assert.ok(await page.locator('.decision').isVisible());
      await resize(390);
      await resize(1360);
      if (id === 'format') {
        await page.locator('.finding').first().click();
        assert.equal(await page.locator('aside h3').textContent(), 'Sentinel');
        assert.equal(await page.locator('.formatNotice').count(), 1);
        await click('lang');
        await snap('formato');
      }
    }
    await go('release');
    await click('export');
    const pending = page.waitForEvent('download');
    await click('json');
    const blob = await pending;
    assert.deepEqual(
      JSON.parse(readFileSync(await blob.path())),
      JSON.parse(readFileSync(join(site, 'release', 'study.json')))
    );
    await click('close');
    assert.deepEqual(errors, []);
    console.log(
      links.length +
        ' links, ' +
        pages +
        ' trial layouts, navigation, evidence, format and JSON export. No HTTP or script errors.'
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
