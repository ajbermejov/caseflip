// Optional maintainer utility. Use the same local setup as the browser smoke tests.
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');
(async () => {
  const html = readFileSync(resolve(process.argv[2], 'index.html'), 'utf8');
  const { answers } = JSON.parse(
    html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]
  );
  const totals = ['index-only', 'index-joins'].map((arm) => {
    const scores = Object.entries(answers)
      .filter(([id]) => id.startsWith('q/npm/' + arm + '/'))
      .flatMap(([, a]) => Object.values(a.score));
    assert.equal(scores.length, 60);
    const count = (status) => scores.filter((x) => x === status).length;
    return [count('part') + count('ok'), count('ok'), count('part')];
  });
  assert.deepEqual(totals, [
    [58, 51, 7],
    [60, 13, 47]
  ]);
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    chromiumSandbox: true,
    args: ['--disable-background-networking', '--disable-sync', '--no-first-run']
  });
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 640 } });
    await page.goto(pathToFileURL(resolve(__dirname, '../site/preview.html')).href);
    await page.evaluate((rows) => {
      const node = (el, tag, cls, s = '') => {
        const item = document.createElement(tag);
        item.className = cls;
        item.textContent = s;
        el.append(item);
        return item;
      };
      ['Correct values', 'Correct with evidence', 'Correct without evidence'].forEach((metric, k) => {
        const row = node(document.querySelector('#metrics'), 'div', 'metric');
        rows.forEach((levels, i) => {
          if (i) node(row, 'span', 'caption', metric);
          const panel = node(row, 'div', i ? 'measure b' : 'measure a');
          node(panel, 'strong', 'number', levels[k]);
          const meter = node(panel, 'span', 'meter');
          for (let n = 0; n < 60; n++) node(meter, 'i', n < levels[k] ? 'on' : '');
        });
      });
    }, totals);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: resolve(__dirname, '../assets/brand/preview.png') });
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
