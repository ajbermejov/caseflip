import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { html } from '../experiments/field/explorer.mjs';
const cli = fileURLToPath(new URL('../caseflip.mjs', import.meta.url));
const read = (p) => readFileSync(p, 'utf8');
test('lab data stays inert and both executable blocks are pinned', () => {
  const payload = { archived: true, raw: '</script><img src="x" onerror="alert(1)"> & ñ' };
  const page = html(payload);
  assert.equal(page.split('</script>').length, 3);
  assert.deepEqual(
    JSON.parse(page.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]),
    payload
  );
  assert.doesNotMatch(page, /<(?:img|link|script)[^>]*(?:src|href)="https?:/);
  for (const tag of ['script', 'style']) {
    const body = page.match(new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>'))[1];
    if (tag === 'script') new Script(body);
    const digest = createHash('sha256').update(body).digest('base64');
    assert.ok(page.includes(tag + "-src 'sha256-" + digest + "'"));
  }
});
test('release can replay a complete offline lab and reuse its design from any directory', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'cf-lab-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const call = (...args) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });
  const version = JSON.parse(read(new URL('../package.json', import.meta.url))).version;
  assert.equal(call('--version').stdout.trim(), 'Caseflip ' + version);
  const first = call('lab', '--out', 'lab');
  assert.equal(first.status, 0, first.stderr);
  const file = (p) => join(cwd, 'lab', p);
  const summary = JSON.parse(read(file('results.json')));
  assert.match(read(file('index.html')), /<html lang="en">/);
  assert.equal(read(file('results.md')), read(file('results.en.md')));
  assert.match(read(file('results.es.md')), /Verificación conjunta/);
  assert.match(read(file('results.en.md')), /Joint verification/);
  assert.equal(summary.totals.answers, 720);
  assert.equal(summary.activation.completed, 48);
  assert.equal(summary.activation.auto.falseActivations, 4);
  assert.equal(summary.activation.answers.auto.correct, 0);
  assert.equal(summary.activation.auto.expectedOnly, 12);
  assert.deepEqual(summary.discrepancies, []);
  assert.equal(summary.comparisons.filter((c) => c.full.decision.verdict === 'inconclusive').length, 15);
  for (const c of summary.comparisons) {
    assert.ok(existsSync(file(c.id + '/index.html')));
    assert.ok(read(file(c.id + '/study.md')).includes('accuracy'));
    assert.match(read(file(c.id + '/study.es.md')), /Resultados por dimensión/);
    assert.equal(read(file(c.id + '/study.en.md')), read(file(c.id + '/study.md')));
    assert.deepEqual(c.full.correct, summary.prior.verdicts[c.id].correct);
  }
  const rows = summary.components['q-npm'].contrasts;
  const x = rows.find((c) => c.from === 'index-only' && c.to === 'index-joins');
  assert.equal(x.decision.verdict, 'descriptive');
  assert.deepEqual(
    [x.overall.delta, ...Object.values(x.dimensions).map((y) => y.delta)],
    [-38, 2, -38, -23]
  );
  const second = call('ablate', file('q-npm/case.json'), file('q-npm/design.json'), '--out', 'verify');
  assert.equal(second.status, 0, second.stderr);
  assert.equal(read(join(cwd, 'verify', 'ablation.json')), read(file('q-npm/ablation.json')));
  const spanish = call('lab', '--lang', 'es', '--out', 'lab-es');
  assert.equal(spanish.status, 0, spanish.stderr);
  const local = (path) => read(join(cwd, 'lab-es', path));
  assert.match(local('index.html'), /<html lang="es">/);
  assert.equal(local('results.md'), read(file('results.es.md')));
  assert.equal(local('results.json'), read(file('results.json')));
  for (const key of Object.keys(summary.components)) {
    assert.equal(local(key + '/index.html'), read(file(key + '/index.es.html')));
    assert.equal(local(key + '/ablation.md'), read(file(key + '/ablation.es.md')));
    assert.match(local(key + '/index.html'), /href="index.en.html"/);
    assert.match(local(key + '/index.en.html'), /href="index.es.html"/);
    assert.doesNotMatch(local(key + '/index.html'), /<script/);
  }
  assert.equal(call('lab', '--out', 'lab').status, 3);
});
