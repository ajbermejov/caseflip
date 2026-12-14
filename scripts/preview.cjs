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
  const scores = Object.entries(answers)
    .filter(([id]) => id.startsWith('q/npm/index-joins/'))
    .flatMap(([, a]) => Object.values(a.score));
  assert.equal(scores.length, 60);
  assert.equal(scores.filter((s) => s === 'ok').length, 13);
  assert.equal(scores.filter((s) => s === 'part').length, 47);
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
      for (const score of rows)
        document.querySelector('#results').appendChild(document.createElement('i')).className = score;
    }, scores);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: resolve(__dirname, '../assets/brand/preview.png') });
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
