// Optional maintainer check. Playwright is supplied by the development environment.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { resolve, join } = require('node:path');
const assert = require('node:assert/strict');

async function inspect(browser, path, capture) {
  const page = await browser.newPage({
    offline: true,
    colorScheme: 'light',
    viewport: { width: 1360, height: 890 }
  });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  await page.goto(pathToFileURL(resolve(path)).href);
  await page.evaluate(() => document.fonts.ready);
  const click = (op) => page.click('[data-do="' + op + '"]');
  const select = (i) => page.selectOption('#suite', String(i));
  const selectAgent = (id) => page.click('.agent[data-id="' + id + '"]');
  const resize = (width, height) => page.setViewportSize({ width, height });
  const snap = async (name) => {
    if (!capture) return;
    await page.evaluate(() => document.getAnimations().forEach((a) => a.finish()));
    await page.screenshot({ path: join(capture, name + '.png'), animations: 'disabled' });
  };
  const reports = await page.evaluate(() =>
    JSON.parse(document.querySelector('#data').textContent).map((r) => r.report)
  );
  assert.equal(reports.length, 4);
  const lang = await page.getAttribute('html', 'lang');
  if (lang === 'en') await snap('english');
  if (lang !== 'es') await click('lang');
  await snap('caseflip');
  await click('theme');
  await snap('caseflip-light');
  await click('theme');
  await resize(390, 1570);
  await snap('mobile');
  await resize(1360, 890);
  await click('input');
  assert.ok(await page.locator('#dialog').isVisible());
  await click('close');
  await click('queue');
  assert.equal(await page.locator('.queue').count(), 2);
  await click('check');
  await click('export');
  for (const kind of ['json', 'review']) {
    const download = page.waitForEvent('download');
    await click(kind);
    const file = await download;
    const value = JSON.parse(require('node:fs').readFileSync(await file.path(), 'utf8'));
    if (kind === 'json') assert.deepEqual(value, reports[0]);
    else assert.equal(value.review.length, 2);
  }
  await click('close');
  await click('replay');
  await page.waitForSelector('[data-do="pause"]');
  await click('pause');
  await click('resume');
  assert.equal(await page.locator('aside h3').textContent(), 'Sentinel');
  await click('pause');
  await click('lang');
  await select(0);
  await snap('cover');
  await click('before');
  await snap('before');
  await click('after');
  await selectAgent('Adversary');
  await snap('adversary');
  await selectAgent('Auditor');
  await snap('audit');
  await click('speed');
  await snap('performance');
  await click('flow');
  await select(3);
  await snap('corrected');
  await select(0);
  let count = 0;
  for (const [i, report] of reports.entries()) {
    await select(i);
    for (const [j, variant] of report.after.entries()) {
      await page.click('[data-index="' + j + '"]');
      for (const side of ['before', 'after']) {
        await click(side);
        assert.equal(
          await page.locator('h2 .dot').getAttribute('class'),
          'dot ' + report[side][j].status
        );
        assert.equal(await page.locator('.meter i').count(), report[side][j].checks.length);
        assert.equal(await page.locator('.agent').count(), 8);
        count++;
      }
    }
  }
  console.log('Matched verdict and check counts across', count, 'recorded responses.');
  await select(0);
  for (const a of reports[0].after[1].orchestration.agents) {
    await selectAgent(a.id);
    assert.equal(await page.locator('aside h3').textContent(), a.id);
  }
  for (const lang of ['en', 'es']) {
    if (lang !== (await page.getAttribute('html', 'lang'))) await click('lang');
    for (const width of [320, 390, 768, 900, 1024, 1360]) {
      await resize(width, 850);
      for (const tab of ['changes', 'speed', 'flow']) {
        await click(tab);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow <= 1, `Overflow ${overflow}px at ${width} on ${tab} / ${lang}`);
        if (tab === 'changes') assert.equal(await page.locator('.diff').count(), 2);
        if (tab === 'speed') assert.equal(await page.locator('table').count(), 2);
      }
    }
  }
  await click('speed');
  await click('jump');
  assert.equal(await page.locator('aside h3').textContent(), 'Orchestrator');
  assert.deepEqual(errors, []);
  console.log(
    'Verified 8 agents, evidence, replay, review, exports, 36 responsive views and zero HTTP requests.'
  );
}
async function run() {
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
    await inspect(browser, process.argv[2] || 'reports/demo/index.html', process.argv[3]);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
