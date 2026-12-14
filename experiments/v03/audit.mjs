// Compare the unchanged recordings with the independent scoring path frozen
// before collection. Only the two receipt fields receive new annotations.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { score } from '../stress/score.mjs';
import { decode } from '../../src/format.mjs';
import { evaluate, overall, PASS, FAIL, UNKNOWN } from '../../src/engine.mjs';
import { study } from '../../src/study.mjs';
import { arms, digest } from '../../src/repeat.mjs';

export const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
export const load = (file) => JSON.parse(read(file));
const schedule = load('../stress/schedule.json');
export const cases = Object.fromEntries(
  ['quota', 'release', 'handoff', 'meter'].map((id) => [
    id,
    load(id === 'meter' ? '../../examples/receipts/case.json' : '../stress/cases/' + id + '.json')
  ])
);
const old = load('../stress/cases/meter.json');
const record = (source, packet, raw) => ({ source, raw, ...schedule.find((r) => r.packet === packet) });

export function historical() {
  const rows = [];
  for (const [i, r] of schedule.entries()) {
    const n = String(1 + Math.floor(i / 4)).padStart(2, '0');
    for (const model of ['sol', 'luna']) {
      const data = load('../stress/answers/' + model + '/' + n + '.json');
      rows.push(record(model, r.packet, data[r.packet]));
    }
    for (const model of ['apple', 'guided']) {
      const folder = model === 'apple' ? 'apple' + (r.block === 3 ? 2 : 1) : model;
      const data = load('../stress/answers/' + folder + '/' + r.packet + '.json');
      assert.equal(data.packet, r.packet);
      rows.push(record(model, r.packet, data.text));
    }
  }
  for (const prefix of ['a', 'b'])
    for (let i = 1; i <= 5; i++) {
      const data = load('../stress/answers/retest/' + prefix + i + '.json');
      for (const [id, answer] of Object.entries(data)) rows.push(record('retest' + i, id, answer));
    }
  assert.equal(rows.length, 232);
  return rows;
}

function totals() {
  return {
    answers: 0,
    formats: { valid: 0, syntax: 0, empty: 0, schema: 0 },
    fields: 0,
    verified: 0,
    failed: 0,
    unverifiable: 0,
    falsePass: 0,
    falseFail: 0,
    contentOnInvalid: 0,
    luna: { base: 0, skill: 0 }
  };
}

export function audit(rows, original = false) {
  const summary = totals();
  for (const { id, variant, raw, source, arm } of rows) {
    const test = original && id === 'meter' ? old : cases[id];
    const { answer, format } = decode(raw, { strict: true });
    const report = evaluate(test, variant, answer, undefined, format);
    summary.answers++;
    summary.formats[format.kind]++;
    if (format.kind !== 'valid') {
      if (report.checks.some((c) => ['Logic', 'Evidence'].includes(c.agent))) summary.contentOnInvalid++;
      continue;
    }
    for (const v of score(variant, answer).values) {
      const state = overall(report.checks.filter((c) => c.id.startsWith(v.field + '.')));
      summary.fields++;
      summary[state]++;
      if (!v.correct && state === PASS) summary.falsePass++;
      if (v.correct && state === FAIL) summary.falseFail++;
      if (source === 'luna' && Object.hasOwn(summary.luna, arm) && state === PASS) summary.luna[arm]++;
    }
  }
  return summary;
}

export function fresh() {
  const results = {},
    rows = [];
  let elapsed = 0;
  for (const [id, test] of Object.entries(cases)) {
    const data = load('recordings/' + id + '.json');
    const seen = new Set();
    assert.equal(data.rounds.length, 5);
    for (const [i, job] of data.order.entries()) {
      const { round, variant, arm, inputHash, elapsedMs } = job;
      assert.equal(job.id, 'p' + String(i + 1).padStart(4, '0'));
      assert.ok(arms.includes(arm));
      assert.ok(elapsedMs >= 0);
      const packet = schedule.find((p) => p.variant === variant && p.id === id && p.arm === arm).packet;
      assert.equal(inputHash, digest(read('../stress/inputs/' + packet + '.txt')));
      seen.add(round + '.' + variant + '.' + arm);
      elapsed += elapsedMs;
      rows.push(record('fresh', packet, data.rounds[round][arm][variant]));
    }
    assert.equal(seen.size, 45);
    results[id] = study(test, data);
  }
  assert.equal(rows.length, 180);
  const summary = audit(rows);
  delete summary.luna;
  return { results, elapsed, summary };
}

export function verify() {
  for (const line of read('../stress/SHA256SUMS').trim().split('\n')) {
    const [sha, file] = line.split('  ');
    assert.equal(digest(read('../stress/' + file)), sha, file);
  }
  const rows = historical();
  const before = audit(rows, true),
    after = audit(rows);
  const { results, elapsed, summary } = fresh();
  assert.equal(before.unverifiable, 2);
  assert.equal(after.unverifiable, 0);
  assert.deepEqual(before.luna, { base: 31, skill: 32 });
  assert.deepEqual(after.luna, { base: 33, skill: 32 });
  assert.deepEqual(before.formats, after.formats);
  for (const r of [before, after, summary]) {
    assert.equal(r.falsePass + r.falseFail + r.contentOnInvalid, 0);
  }
  const trials = Object.values(results).map(({ rounds, ...s }) => s);
  return { results, metrics: { before, after, summary, elapsed, trials } };
}
