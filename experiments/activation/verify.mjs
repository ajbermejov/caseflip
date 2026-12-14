import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { digest, jobs, protocol, read } from './pilot.mjs';

export const protocolHash = '3084c157d9d966b01af43b74a2720e6deda2cb2be8eb4a3e066dec69daad7e1b';
const summary = () => ({ total: 0, correct: 0 });
const attempts = () => ({
  positive: 0,
  expectedOnly: 0,
  missed: 0,
  wrong: 0,
  negative: 0,
  falseActivations: 0,
  errors: 0,
  calls: 0
});

export function classify(job, entry) {
  assert.equal(entry.id, job.id);
  assert.equal(entry.requestHash, job.requestHash);
  assert.ok(Number.isInteger(entry.ms) && entry.ms >= 0);
  assert.ok(Array.isArray(entry.deliveries));
  const names = new Set();
  for (const delivery of entry.deliveries) {
    const registered = job.request.tools.find((t) => t.name === delivery.name);
    assert.ok(registered, 'Unregistered delivery');
    assert.deepEqual(delivery, registered, 'Policy content differs from the predeclared body');
    names.add(delivery.name);
  }
  const error = typeof entry.error === 'string';
  assert.ok(
    error
      ? entry.error.length > 0 && entry.answer === undefined
      : typeof entry.answer === 'string' && entry.error === undefined
  );
  const target = job.test.target;
  let classification = 'not-offered';
  if (job.arm === 'auto') {
    if (error) classification = 'error';
    else if (!target) classification = names.size ? 'falseActivations' : 'noSelection';
    else if (!names.size) classification = 'missed';
    else classification = names.size === 1 && names.has(target) ? 'expectedOnly' : 'wrong';
  }
  return {
    id: job.id,
    target,
    arm: job.arm,
    ms: entry.ms,
    classification,
    error,
    correct: !error && entry.answer.trim() === job.test.key,
    delivered: entry.deliveries.map((d) => d.name)
  };
}

export function score(bytes) {
  assert.equal(digest(read('protocol.json')), protocolHash);
  // Pin the published wording separately while preserving the original collection manifest.
  const publishedPlan = 'e17993f305416c11819b831a7fdfd8c6e7f0e630d93ee1b8e874a0091326f9b8';
  assert.deepEqual(protocol, { ...JSON.parse(read('protocol.json')), 'PLAN.md': publishedPlan });
  const entries = bytes
    .trimEnd()
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.equal(entries.length, jobs.length, 'Incomplete trial');
  const results = entries.map((entry, i) => classify(jobs[i], entry));
  const auto = attempts(),
    byTool = {},
    answers = { base: summary(), auto: summary(), forced: summary() };
  const controls = { base: summary(), auto: summary() };
  for (const r of results) {
    const answer = (r.target ? answers : controls)[r.arm];
    answer.total++;
    answer.correct += Number(r.correct);
    if (r.arm !== 'auto') continue;
    const group = (byTool[r.target || 'control'] ??= attempts());
    for (const counter of [auto, group]) {
      counter[r.target ? 'positive' : 'negative']++;
      counter.calls += r.delivered.length;
      if (r.error) counter.errors++;
      else if (r.classification !== 'noSelection') counter[r.classification]++;
    }
  }
  const errors = results.filter((r) => r.error).length;
  return {
    protocolHash,
    recordingHash: digest(bytes),
    attempts: entries.length,
    completed: entries.length - errors,
    errors,
    auto,
    byTool,
    answers,
    controls,
    totalMs: results.reduce((n, r) => n + r.ms, 0),
    results
  };
}

export function verify() {
  const report = score(read('recordings.jsonl'));
  assert.deepEqual(report, JSON.parse(read('results.json')), 'Archived activation results changed');
  return report;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const input = process.argv[2];
  const report = input ? score(readFileSync(input, 'utf8')) : verify();
  console.log(JSON.stringify(report, (k, v) => (!input && k === 'results' ? undefined : v), 2));
}
