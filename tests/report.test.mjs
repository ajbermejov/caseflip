import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { Script } from 'node:vm';
import { readFileSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { demoCases, load } from '../src/examples.mjs';
import { evaluate, replay } from '../src/engine.mjs';
import { standalone } from '../src/report/html.mjs';
import { challenge, prepareChallenge } from '../src/challenge.mjs';

const read = (file) => load(new URL('../examples/' + file + '.json', import.meta.url));
const getData = (s) =>
  JSON.parse(s.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
const documentHtml = standalone(demoCases(), 'es');

test('standalone reports use the same mint and coral logo as the demo', () => {
  const logo = readFileSync(new URL('../assets/brand/mark.svg', import.meta.url));
  const css = readFileSync(new URL('../assets/fonts/type.css', import.meta.url), 'utf8');
  for (const [color, hex] of [
    ['mint', '#64f0c4'],
    ['coral', '#ff9b72']
  ]) {
    assert.ok(logo.toString().includes(`fill="${hex}"`));
    assert.ok(css.includes(`--${color}: ${hex};`));
  }
  assert.ok(documentHtml.includes('data:image/svg+xml;base64,' + logo.toString('base64')));
});

test('Pages uses one content-addressed logo for the browser tab and page header', (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'caseflip-icon-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const site = join(tmp, 'site');
  const root = new URL('../', import.meta.url);
  execFileSync(process.execPath, ['scripts/build-pages.mjs', site], { cwd: root });
  const logo = readFileSync(new URL('assets/brand/mark.svg', root));
  const hash = createHash('sha256').update(logo).digest('hex').slice(0, 12);
  for (const file of ['index.html', 'study.html']) {
    const html = readFileSync(join(site, file), 'utf8');
    const icon = html.match(/<link rel="icon"[^>]*href="([^"]+)"/)?.[1];
    assert.equal(icon, './caseflip-' + hash + '.svg', file);
    assert.ok(html.includes('<img src="' + icon + '"'), file);
    assert.deepEqual(readFileSync(join(site, icon)), logo);
  }
  assert.deepEqual(readFileSync(join(site, 'mark.svg')), logo);
});

test('offline document embeds the four local font files, matching CSP, one program and all demo variants', () => {
  const data = getData(documentHtml);
  assert.deepEqual(
    data.map((x) => x.report.after.length),
    [4, 3, 3, 1]
  );
  assert.match(documentHtml, /<html lang="es">/);
  assert.equal((documentHtml.match(/data:font\/woff2/g) || []).length, 4);
  assert.match(documentHtml, /IBM Plex Sans/);
  assert.match(documentHtml, /IBM Plex Mono/);
  assert.match(documentHtml, /Barlow Condensed/);
  assert.match(documentHtml, /The Barlow Project Authors/);
  assert.match(documentHtml, /SIL OPEN FONT LICENSE/);
  assert.doesNotMatch(documentHtml, /<(?:script|link|img)[^>]+(?:src|href)="https?:/);
  assert.match(documentHtml, /connect-src 'none'/);
  for (const tag of ['script', 'style']) {
    const blocks = [
      ...documentHtml.matchAll(new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>', 'g'))
    ];
    assert.equal(blocks.length, 1);
    const program = blocks[0][1];
    if (tag === 'script') new Script(program);
    const digest = createHash('sha256').update(program).digest('base64');
    assert.ok(documentHtml.includes(tag + "-src 'sha256-" + digest + "'"));
  }
});

test('pasted content cannot close the data block and survives serialization', () => {
  const spec = read('timezone/case');
  const raw = 'Example </script> & <b>raw</b> "words"';
  const page = standalone([{ test: spec, report: evaluate(spec, 'base', raw) }]);
  assert.equal(getData(page)[0].report.answer, raw);
  assert.equal(page.split('</script>').length, 3);
  assert.ok(!page.includes(raw));
});

test('single variant report includes only the applicable document set', () => {
  const spec = read('release/case');
  const report = evaluate(spec, 'missing', read('release/with').missing);
  const [data] = getData(standalone([{ test: spec, report }]));
  assert.deepEqual(Object.keys(data.documents), ['missing']);
  assert.ok(!Object.hasOwn(data.documents.missing, 'approval'));
});

test('all guided challenge answers keep the expected mutations and invariants', () => {
  const spec = read('release/case');
  const orig = structuredClone(spec);
  const { key, prompts, mapping } = challenge(spec);
  assert.deepEqual(spec, orig);
  assert.equal(Object.keys(mapping).length, 5);
  assert.deepEqual(
    Object.keys(prompts.sample005.documents),
    Object.keys(prompts.sample001.documents).reverse()
  );
  assert.equal(prompts.sample003.documents.approval, undefined);
  const ans = read('release/with');
  const bundle = Object.fromEntries(Object.entries(mapping).map(([k, v]) => [k, ans[v.variant]]));
  const results = replay(key, bundle);
  assert.equal(results.at(-1).orchestration.perturbation.fields[0].observed, 'stable');
  assert.equal(results[1].orchestration.perturbation.fields[0].observed, 'change');
  assert.equal(results.at(-1).checks.at(-1).status, 'verified');
});

test('challenge preserves reference deletions, with no phantom order probe', () => {
  const spec = read('timezone/case');
  spec.variants.base.change = { screen: null };
  spec.variants.base.expect.timezone.reject = [];
  const { key, prompts } = challenge(spec);
  assert.equal(Object.keys(key.variants).length, 1);
  assert.equal(prompts.sample001.documents.screen, undefined);
});

test('challenge exports only neutral prompts under inputs and refuses overwrites', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'cf-packets-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const output = join(dir, 'out');
  const spec = read('meeting/case');
  prepareChallenge(spec, output);
  const inputs = join(output, 'inputs');
  for (const file of readdirSync(inputs)) {
    assert.match(file, /^sample\d+.json$/);
    const obj = load(join(inputs, file));
    assert.deepEqual(Object.keys(obj), ['task', 'documents', 'actions', 'output']);
  }
  assert.throws(() => prepareChallenge(spec, output));
});

test('recorded assistant pair reproduces the predeclared result and no difference', () => {
  const dir = new URL('../experiments/dispatch/', import.meta.url);
  const spec = load(new URL('case.json', dir));
  for (const arm of ['control', 'guided']) {
    const rs = replay(spec, load(new URL(arm + '.json', dir)));
    assert.equal(rs.length, 4);
    assert.ok(rs.every((r) => r.status === 'verified'));
    assert.equal(rs.at(-1).answer.fields.pickup.value, null);
  }
  assert.equal(
    readFileSync(new URL('control.json', dir), 'utf8'),
    readFileSync(new URL('guided.json', dir), 'utf8')
  );
});
