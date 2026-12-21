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
    const base = pathToFileURL(resolve(dir, 'study.html')).href;
    await p.goto(base);
    await p.evaluate(() => document.fonts.ready);
    assert.deepEqual(errors, []);
    const text = (sel) => p.locator(sel).innerText();
    const version = () => text('#record .a .line strong');
    const checkRecordedFields = async (fieldName) => {
      const summaries = p.locator('#record summary');
      const details = p.locator('#record details');
      const conditions = await p.locator('h1 strong').allTextContents();
      assert.equal(await summaries.count(), 2);
      const expanded = () => details.evaluateAll((nodes) => nodes.map((node) => node.open));
      assert.deepEqual(await expanded(), [false, false]);

      // Start on the control immediately before the recorded fields.
      await p.locator('#sourceMode button:last-child').focus();
      for (let i = 0; i < 2; i++) {
        const summary = summaries.nth(i);
        assert.equal(await summary.innerText(), fieldName);
        const label = fieldName + ', ' + conditions[i];
        assert.equal(await summary.getAttribute('aria-label'), label);
        await p.keyboard.press('Tab');
        assert.ok(
          await summary.evaluate((node) => {
            const style = getComputedStyle(node);
            // Read the alpha channel without assuming a particular CSS color syntax.
            const ctx = new OffscreenCanvas(1, 1).getContext('2d');
            ctx.fillStyle = style.outlineColor;
            ctx.fillRect(0, 0, 1, 1);
            return node === document.activeElement && node.matches(':focus-visible') &&
              style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0 &&
              parseFloat(style.opacity) > 0 && ctx.getImageData(0, 0, 1, 1).data[3] > 0;
          }),
          'visible keyboard focus on ' + label
        );
        await p.keyboard.press('Enter');
        assert.deepEqual(await expanded(), [i === 0, i === 1]);
        await p.keyboard.press('Space');
        assert.deepEqual(await expanded(), [false, false]);
      }
    };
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
    assert.deepEqual(await p.locator('#metrics .number').allTextContents(), [
      '58',
      '60',
      '51',
      '13',
      '7',
      '47'
    ]);
    assert.deepEqual(
      await p.locator('.meter').evaluateAll((ms) => ms.map((m) => m.querySelectorAll('.on').length)),
      [58, 60, 51, 13, 7, 47]
    );
    assert.equal(await p.locator('.meter i').count(), 360);
    assert.deepEqual(await p.locator('h1 strong').allTextContents(), [
      'Table only',
      'With instructions'
    ]);
    assert.ok(await p.evaluate(() => document.fonts.check('800 48px "Barlow Condensed"')));
    assert.equal(
      await p
        .locator('.measure.a')
        .first()
        .evaluate((e) => getComputedStyle(e.querySelector('strong')).color),
      'rgb(100, 240, 196)'
    );
    assert.equal(
      await p
        .locator('.measure.b')
        .first()
        .evaluate((e) => getComputedStyle(e.querySelector('strong')).color),
      'rgb(255, 155, 114)'
    );
    assert.equal(await text('.map h2'), 'Do the sources support the answer?');
    assert.equal(await text('#place'), 'Field 36 of 60');
    await snapshot('en');
    await checkRecordedFields('Recorded field');
    await p.click('#arms button:last-child');
    assert.equal(await version(), '7.1.2');
    assert.equal(await text('#record .b .line strong'), '7.1.2');
    assert.match(await text('#record .b'), /Missing sources/);
    await p.click('#sourceMode button:last-child');
    assert.equal(await p.locator('#record .source').count(), 4);
    await checkRecordedFields('Recorded field');
    assert.match(await text('#record .a'), /minipass/);
    assert.match(await text('#record .b'), /minipass/);
    assert.match(await text('#record .b .coverage'), /0 of 2/);
    await p.click('#sourceMode button:first-child');
    assert.match(await text('#record .a'), /promzard/);
    assert.equal(await p.locator('#grid .part').count(), 47);
    for (const w of [1440, 1280, 1101, 1024, 840, 768, 575, 430, 390, 360, 320]) {
      await p.setViewportSize({ width: w, height: 900 });
      for (let i = 0; i < 2; i++) {
        await p.click('#lang');
        assert.equal(await p.locator('html').getAttribute('lang'), i ? 'en' : 'es');
        assert.deepEqual(
          await p.locator('.links a').evaluateAll((as) => as.map((a) => a.search)),
          Array(2).fill(i ? '?lang=en' : '?lang=es')
        );
        assert.equal(await version(), '7.1.2');
        assert.ok(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          'overflow ' + w
        );
        assert.equal(
          await text('.map h2'),
          i ? 'Do the sources support the answer?' : '¿Las citas respaldan la respuesta?'
        );
        assert.equal(await text('#place'), i ? 'Field 36 of 60' : 'Campo 36 de 60');
        assert.deepEqual(
          await p.locator('h1 strong').allTextContents(),
          i ? ['Table only', 'With instructions'] : ['Solo tabla', 'Con instrucciones']
        );
        assert.ok(
          await p
            .locator('h1 strong')
            .evaluateAll((items) => items.every((el) => el.scrollWidth <= el.clientWidth + 1)),
          'headline ' + w
        );
        if (w === 1440 && !i) {
          await snapshot('es');
          await checkRecordedFields('Campo original');
          await p.click('#sourceMode button:last-child');
          assert.match(await text('#record .a .coverage'), /0 de 2/);
          await snapshot('fuentes');
          await checkRecordedFields('Campo original');
          await p.click('#sourceMode button:first-child');
        }
        if (w === 320 && !i) await snapshot('compact');
        if (w === 390) await snapshot(i ? 'mobile' : 'movil');
      }
    }
    await p.click('#arms button:first-child');
    await p.click('#grid button.miss >> nth=0');
    assert.equal(await text('#record .a .bad'), 'Incorrect value');
    await p.keyboard.press('ArrowRight');
    const active = () => p.locator('#grid [aria-pressed=true]').getAttribute('aria-label');
    const saved = await active();
    await p.click('#next');
    assert.notEqual(saved, await active());
    await p.click('#prev');
    assert.equal(saved, await active());
    await p.click('#record .a summary');
    assert.match(await text('#record .a pre'), /citations/);
    await p.goto(base + '?lang=es');
    assert.equal(await p.locator('html').getAttribute('lang'), 'es');
    assert.match(await text('#record'), /Citas equivocadas/);
    const open = (sub, lang) =>
      p.goto(pathToFileURL(resolve(dir, sub, 'index.html')).href + '?lang=' + lang);
    const checkLanguage = async (lang, selector) => {
      assert.equal(await p.locator('html').getAttribute('lang'), lang);
      assert.equal(
        await p.locator(selector).evaluate((a) => a.href),
        new URL('../index.html?lang=' + lang, p.url()).href
      );
    };
    for (const lang of ['es', 'en']) {
      await open('lab', lang);
      await checkLanguage(lang, '.brand');
      assert.equal(await p.locator('.square').count(), 360);
      const [summary] = await Promise.all([p.waitForEvent('download'), p.click('#summary')]);
      assert.equal(
        require('node:fs').readFileSync(await summary.path(), 'utf8'),
        require('node:fs').readFileSync(resolve(dir, 'lab', 'results.' + lang + '.md'), 'utf8')
      );
      await p.click('#components');
      const target = await p.locator('aside a').getAttribute('href');
      await p.goto(new URL(target, p.url()).href);
      await checkLanguage(lang, 'header nav a:first-child');
      for (const width of [1440, 390, 320]) {
        await p.setViewportSize({ width, height: 900 });
        assert.ok(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          'components ' + width
        );
      }
      if (lang === 'es') await snapshot('componentes-320');
      await p.click('header nav a[lang]');
      await checkLanguage(lang === 'es' ? 'en' : 'es', 'header nav a:first-child');
      await p.setViewportSize({ width: 1280, height: 940 });
      for (const [sub, name] of [
        ['examples', 'release'],
        ['lab/q-npm-index-only', 'study']
      ]) {
        await open(sub, lang);
        await checkLanguage(lang, '.brand a');
        if (sub === 'examples') assert.equal(await p.locator('.agent').count(), 8);
        await p.click('[data-do="export"]');
        const link = p.locator('[data-do="markdown"]');
        const [file] = await Promise.all([p.waitForEvent('download'), link.click()]);
        assert.equal(file.suggestedFilename(), name + '.' + lang + '.md');
        assert.equal(
          require('node:fs').readFileSync(await file.path(), 'utf8'),
          require('node:fs').readFileSync(resolve(dir, sub, name + '.' + lang + '.md'), 'utf8')
        );
        await p.keyboard.press('Escape');
        await p.click('[data-do="lang"]');
        await checkLanguage(lang === 'es' ? 'en' : 'es', '.brand a');
      }
    }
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
