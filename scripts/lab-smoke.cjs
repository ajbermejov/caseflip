const { chromium } = require('playwright');
const { join, resolve } = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
(async () => {
  const [site, shots] = process.argv.slice(2);
  if (shots) require('node:fs').mkdirSync(shots);
  const browser = await chromium.launch({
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
    const p = await browser.newPage({ offline: true, viewport: { width: 1440, height: 950 } });
    p.setDefaultTimeout(3000);
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (e) => {
      if (e.type() === 'error') errs.push(e.text());
    });
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) errs.push('network');
    });
    const base = pathToFileURL(resolve(site, 'index.html')).href;
    await p.goto(base + '?lang=en');
    await p.evaluate(() => document.fonts.ready);
    const snap = async (name, fullPage = true) => {
      if (!shots) return;
      await p.mouse.move(0, 0);
      await p.evaluate(() => {
        window.scrollTo(0, 0);
        document.activeElement?.blur();
      });
      await p.screenshot({ path: join(shots, name + '.png'), fullPage });
    };
    const resize = async (width) => {
      await p.setViewportSize({ width, height: 950 });
      await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1),
        'Overflow ' + width
      );
    };
    assert.deepEqual(errs, []);
    const language = () => p.locator('html').getAttribute('lang');
    const chosen = () => p.locator('.picked').getAttribute('data-cell');
    assert.equal(await language(), 'en');
    assert.equal(await p.locator('#order').innerText(), 'Trial 1 of 2');
    assert.equal(await p.locator('#date').innerText(), 'Dec 14, 2026');
    assert.equal(await p.locator('#summary').innerText(), 'Download report (.md)');
    await snap('compare-en');
    const start = await chosen();
    assert.equal(await p.locator('#compare').innerText(), 'Compare');
    const [csv] = await Promise.all([p.waitForEvent('download'), p.click('#save')]);
    assert.match(
      require('node:fs').readFileSync(await csv.path(), 'utf8'),
      /"model","collection","case"/
    );
    await p.click('#lang');
    assert.equal(await language(), 'es');
    assert.equal(await chosen(), start);
    assert.equal(await p.locator('#summary').getAttribute('href'), 'results.es.md');
    assert.equal(await p.locator('#order').innerText(), 'Ensayo 1 de 2');
    assert.equal(await p.locator('#date').innerText(), '14 dic. 2026');
    assert.equal(await p.locator('#summary').innerText(), 'Descargar informe (.md)');
    await snap('comparativa');
    assert.equal(await p.locator('.square').count(), 360);
    assert.equal(await p.locator('.picked').count(), 1);
    assert.deepEqual(await p.locator('.source b').allTextContents(), ['B', 'D', 'C', 'A']);
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('DOM.enable');
    await cdp.send('CSS.enable');
    const root = (await cdp.send('DOM.getDocument')).root.nodeId;
    for (const [selector, expected] of Object.entries({
      '.brand': /IBM Plex Sans/,
      '.section-top h2': /Barlow/,
      '#suiteLabel': /IBM Plex Sans/,
      '.rowname': /IBM Plex Sans/,
      '.source b': /IBM Plex Mono/,
      '.num': /IBM Plex Mono/
    })) {
      const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root, selector });
      const fonts = (await cdp.send('CSS.getPlatformFontsForNode', { nodeId })).fonts;
      assert.ok(
        fonts.some((f) => f.isCustomFont && expected.test(f.familyName)),
        selector
      );
      console.log(
        selector,
        fonts.map((f) => f.familyName)
      );
    }

    await p.locator('#trace').click();
    await snap('agentes');
    assert.equal(await p.locator('.stage').count(), 8);
    await p.click('[data-stage="Logic"]');
    assert.equal(await p.locator('.casetitle').innerText(), 'Logic');
    await p.click('#map');
    await p.click('#meta');
    await p.keyboard.press('Escape');
    await p.click('#original');
    assert.ok((await p.locator('pre').textContent()).includes('7.1.2'));
    await p.click('#close');
    const [file] = await Promise.all([p.waitForEvent('download'), p.click('#save')]);
    const path = await file.path();
    assert.equal(require('node:fs').readFileSync(path, 'utf8').trim().split('\n').length, 361);
    await p.click('[data-cell="index-joins/4/1/1"]');
    assert.equal(await p.locator('.none').count(), 1);
    await p.keyboard.press('ArrowUp');
    assert.equal(await p.locator('.picked').getAttribute('data-cell'), 'index-joins/4/1/0');
    await p.click('#dimensions');
    await p.click('[data-study="index-joins"]');
    await snap('dimensiones');
    await p.click('[data-metric="compliance"]');
    assert.equal(await p.locator('.casetitle').innerText(), 'Cumplimiento');
    await p.click('#lang');
    assert.equal(await p.locator('.casetitle').innerText(), 'Compliance');
    assert.match(await p.locator('aside a').getAttribute('href'), /index\.html\?lang=en$/);
    await p.click('#lang');
    await p.click('#components');
    await p.click('[data-part="3"]');
    await snap('componentes');
    assert.match(await p.locator('aside').innerText(), /Solo descriptivo/);
    assert.match(await p.locator('aside a').getAttribute('href'), /index\.es\.html$/);
    await p.click('#pilot');
    await snap('activacion');
    const task = await p.locator('.casetitle').innerText();
    for (const arm of ['Base', 'Incluida', 'Automática']) {
      await p.getByRole('button', { name: arm, exact: true }).click();
      assert.equal(await p.locator('.casetitle').innerText(), task);
      assert.equal(await p.locator('[data-sample][aria-pressed="true"]').innerText(), arm);
    }
    await p.click('[data-step="sample+"]');
    await p.click('#compare');
    for (const w of [1280, 1024, 970, 820, 650, 430, 390, 360, 320]) {
      await resize(w);
      await p.selectOption('#suite', 'iana');
      await p.selectOption('#model', 's');
      await p.click('[data-var="5"]');
      assert.equal(await p.locator('.casetitle').innerText(), 'America/St_Johns');
      await resize(w);
      for (const id of ['compare', 'dimensions', 'components', 'pilot', 'path']) {
        await p.click('#' + id);
        await resize(w);
        if (w === 320) await snap('compact-' + id);
        await p.click('#lang');
        assert.equal(await language(), 'en');
        await resize(w);
        await p.click('#lang');
      }
      await p.click('#compare');
      await p.selectOption('#suite', 'npm');
      await p.selectOption('#model', 'q');
    }
    await resize(390);
    await p.goto(base + '?lang=es');
    await p.evaluate(() => document.fonts.ready);
    await snap('movil');
    await p.click('#path');
    await snap('agentes-movil');
    assert.deepEqual(errs, []);
    console.log('OK · local, 360 marks/view, selectors, 8 agents, CSV, keyboard, 10 widths');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
