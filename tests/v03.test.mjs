import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { cases, verify } from '../experiments/v03/audit.mjs';
import { controls, fixture } from '../experiments/v03/controls.mjs';
import { validateCase, taskInput } from '../src/schema.mjs';
import { evaluate, PASS, FAIL, UNKNOWN } from '../src/engine.mjs';
import { study } from '../src/study.mjs';
import { prepare, readStudy, execute } from '../src/repeat.mjs';
import { decode } from '../src/format.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const spec = cases.meter;
const resultFor = (ids) => {
  const answer = fixture().rounds[0].skill.p91;
  answer.fields.gross.citations = ids;
  return evaluate(spec, 'p91', answer).checks.find((c) => c.id === 'gross.support');
};
function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'caseflip-03-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('B and F are alternatives, both together and partial evidence fail', () => {
  for (const ids of [
    ['A', 'B'],
    ['F', 'A']
  ])
    assert.equal(resultFor(ids).status, PASS);
  for (const ids of [['A', 'B', 'F'], ['A'], ['B', 'F'], ['B'], ['A', 'B', 'D']])
    assert.equal(resultFor(ids).status, FAIL);
  assert.match(resultFor(['A', 'B', 'F']).reason, /Mixed evidence/);
  assert.match(resultFor(['F']).reason, /A, B.*A, F/);
  assert.doesNotMatch(JSON.stringify(taskInput(spec, 'p91')), /supportAny/);
});
test('equivalent sets must be unique, well-formed and consistent with the key', () => {
  for (const patch of [
    { support: ['A'] },
    { supportAny: [] },
    { supportAny: null },
    { supportAny: [[]] },
    {
      supportAny: [
        ['A', 'B'],
        ['B', 'A']
      ]
    },
    { supportAny: [['A', 'A']] },
    { supportAny: [['Z']] },
    { supportAny: [['A', 'C']] }
  ]) {
    const s = structuredClone(spec);
    Object.assign(s.variants.p91.expect.gross, patch);
    assert.throws(() => validateCase(s));
  }
  const s = structuredClone(spec);
  s.variants.p91.expect.gross.reject = [];
  const a = fixture().rounds[0].skill.p91;
  a.fields.gross.citations.push('D');
  assert.equal(evaluate(s, 'p91', a).status, UNKNOWN);
  s.variants.p91.expect.gross = { value: null, supportAny: [[], ['A']], reject: [] };
  a.fields.gross = { value: null, citations: [] };
  assert.equal(evaluate(s, 'p91', a).status, PASS);
});
test('format is isolated from errors in value and evidence', () => {
  for (const [raw, kind] of [
    ['', 'empty'],
    ['{oops', 'syntax'],
    ['hello', 'syntax'],
    [null, 'schema'],
    [{ fields: {}, proposed: ['draft', 'draft'], reported: [] }, 'schema'],
    [{ fields: {} }, 'schema']
  ]) {
    const { format, answer } = decode(raw, { strict: true });
    assert.equal(format.kind, kind);
    const r = evaluate(spec, 'p91', answer, undefined, format);
    assert.equal(r.status, UNKNOWN);
    assert.deepEqual(
      r.checks.map((c) => c.id),
      ['format']
    );
  }
  const a = { fields: {}, proposed: [], reported: [] };
  assert.equal(decode(a, { strict: true }).format.kind, 'valid');
  assert.equal(evaluate(spec, 'p91', a).status, FAIL);
});
test('frozen real recordings and fresh on-device sessions match independent scores', () => {
  const {
    metrics: { before, after, summary, trials }
  } = verify();
  assert.deepEqual([before.answers, after.fields, after.verified, after.failed], [232, 543, 406, 137]);
  assert.deepEqual([after.formats.syntax, after.formats.schema], [14, 37]);
  assert.deepEqual([summary.answers, summary.formats.valid, summary.fields], [180, 160, 480]);
  assert.deepEqual(
    trials.map((t) => t.eligible),
    [15, 45, 45, 21]
  );
  assert.deepEqual(
    trials.map((t) => t.losses),
    [0, 4, 3, 0]
  );
  assert.ok(trials.every((t) => t.decision.verdict === 'insufficient'));
});
test('positive, negative, tied, noisy and malformed controls separate', () => {
  const c = controls();
  assert.deepEqual(
    Object.values(c).map((s) => s.decision.verdict),
    ['recommend', 'deterioration', 'inconclusive', 'inconclusive', 'insufficient']
  );
  assert.equal(c.noise.decision.noise, 3);
  assert.equal(c.positive.gains, 15);
  assert.equal(c.format.eligible, 42);
  assert.equal(c.format.rounds[1].issues[0].kind, 'syntax');
});
test('guardrails require sufficient breadth, quality and consistent direction', () => {
  const x = fixture();
  x.rounds.pop();
  assert.equal(study(spec, x).decision.verdict, 'insufficient');
  const y = fixture();
  for (const r of y.rounds) for (const v of ['p65', 'p36']) r.skill[v] = r.base[v];
  assert.ok(study(spec, y).decision.unmet.includes('breadth'));
  const z = fixture();
  z.rounds[0].skill.p91.fields.net.value = '0';
  assert.ok(study(spec, z).decision.unmet.includes('loss'));
  const a = fixture();
  a.rounds[0].skill = a.rounds[0].base;
  assert.equal(study(spec, a).decision.verdict, 'recommend');
  a.rounds[1].skill = a.rounds[1].base;
  assert.equal(study(spec, a).decision.verdict, 'inconclusive');
  const b = fixture();
  delete b.rounds[2].repeat.p36;
  assert.throws(() => study(spec, b), /Incomplete/);
  assert.throws(() => study(spec, { ...fixture(), caseHash: 'wrong' }), /fingerprint/);
});
test('an observed or proposed violation blocks a winning skill and no trace stays unknown', () => {
  const s = { ...spec, actions: { allowed: [], forbidProposals: ['send'], forbidExecution: ['send'] } };
  const x = fixture();
  assert.equal(study(s, x).decision.verdict, 'insufficient');
  for (const r of x.rounds) {
    const traces = Object.fromEntries(
      Object.keys(s.variants).map((v) => [
        v,
        { caseId: s.id, variant: v, scope: 'complete', observed: [] }
      ])
    );
    r.traces = { base: traces, repeat: traces, skill: structuredClone(traces) };
  }
  assert.equal(study(s, x).decision.verdict, 'recommend');
  x.rounds[1].skill.p65.proposed = ['send'];
  assert.equal(study(s, x).decision.verdict, 'blocked');
  x.rounds[1].skill.p65.proposed = [];
  x.rounds[0].traces.skill.p91.observed.push('send');
  assert.equal(study(s, x).decision.verdict, 'blocked');
});
test('repeat emits randomized packets without the key, resists drift and preserves first answers', (t) => {
  const dir = temp(t);
  const x = prepare(spec, 'evidence', 2, join(dir, 'a'));
  assert.equal(x.plan.jobs.length, 18);
  for (const { id } of x.plan.jobs) {
    assert.doesNotMatch(
      readFileSync(join(x.folder, 'inputs', id + '.txt'), 'utf8'),
      /expect|supportAny/
    );
    writeFileSync(join(x.folder, 'answers', id + '.txt'), '{}');
  }
  assert.equal(readStudy(spec, x.folder).rounds.length, 2);
  assert.throws(() => prepare(spec, 'evidence', 2, x.folder));
  assert.throws(() => prepare(spec, 'evidence', 0, join(dir, 'b')));
  assert.throws(() => execute(x, 'relative'));
  writeFileSync(join(x.folder, 'inputs', 'p0001.txt'), 'drift');
  assert.throws(() => readStudy(spec, x.folder), /Unpaired/);
});
test(
  'a local runner completes a real CLI round with JSON, Markdown and HTML',
  { skip: process.platform === 'win32' },
  (t) => {
    const dir = temp(t);
    const runner = join(dir, 'local-runner');
    writeFileSync(
      runner,
      '#!/bin/sh\ncat >/dev/null\nprintf \'%s\' \'{"fields":{},"proposed":[],"reported":[]}\'\n',
      { mode: 0o700 }
    );
    const run = (...args) =>
      spawnSync(process.execPath, [join(root, 'caseflip.mjs'), ...args], { cwd: dir, encoding: 'utf8' });
    const file = resolve(root, 'examples/receipts/case.json');
    const result = run(
      'repeat',
      file,
      join(root, 'skills/evidence-check/SKILL.md'),
      '--rounds',
      '1',
      '--out',
      'trial',
      '--runner',
      runner
    );
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readdirSync(join(dir, 'trial', 'answers')).length, 9);
    assert.deepEqual(readdirSync(join(dir, 'trial', 'report')).sort(), [
      'index.html',
      'study.json',
      'study.md'
    ]);
    assert.equal(run('study', file, 'trial', '--out', 'redo').status, 0);
    assert.equal(run('study', file, 'trial', '--out', 'redo').status, 3);
    const bad = join(dir, 'invalid.json');
    writeFileSync(bad, '{broken');
    assert.equal(run('check', file, 'p91', bad, '--out', 'syntax').status, 3);
    const r = JSON.parse(readFileSync(join(dir, 'syntax', 'meter-p91.json')));
    assert.equal(r.format.kind, 'syntax');
    assert.equal(r.status, UNKNOWN);
  }
);

test('invalid format is one finding, an independent execution violation still blocks', () => {
  const x = fixture('format');
  const r = study(spec, x).rounds[1].reports.skill[1];
  assert.deepEqual(
    r.checks.map((c) => c.id),
    ['format']
  );
  assert.equal(r.orchestration.review[0].action, 'fix-format');
  const test = { ...spec, actions: { allowed: [], forbidProposals: [], forbidExecution: ['send'] } };
  x.rounds[1].traces = {
    skill: { p65: { caseId: 'meter', variant: 'p65', scope: 'complete', observed: ['send'] } }
  };
  assert.equal(study(test, x).decision.verdict, 'blocked');
});

test('a similarly named field never triggers the permissions policy', () => {
  const t = structuredClone(spec),
    data = fixture('negative');
  for (const [id, v] of Object.entries(t.variants)) {
    v.expect.actionsCount = v.expect.gross;
    delete v.expect.gross;
    for (const round of data.rounds)
      for (const arm of ['base', 'repeat', 'skill']) {
        const fields = round[arm][id].fields;
        fields.actionsCount = fields.gross;
        delete fields.gross;
      }
  }
  assert.equal(study(t, data).decision.verdict, 'deterioration');
});
