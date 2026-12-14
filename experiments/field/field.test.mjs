import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluate, readPlan, parseRun } from './score.mjs';
import { cases, suites, rounds, arms, fields, skills, prompt } from './design.mjs';
import { indexRows } from './skills/index-joins/scripts/index.mjs';
import { inspect, lookup } from './reference.mjs';

test('Fixed inputs, balanced rotations, seed pairing and strict split boundary', () => {
  const { jobs } = readPlan();
  assert.equal(jobs.length, 360);
  assert.equal(new Set(jobs.map((x) => x.id)).size, 360);
  assert.ok(
    jobs.every(
      (x, i) =>
        x.split === (i < 180 ? 'main' : 'reserved') &&
        x.split === (Number(x.variant[1]) <= 3 ? 'main' : 'reserved')
    )
  );
  for (const suite of suites) {
    const targets = new Set();
    for (const [variant, v] of Object.entries(cases[suite].variants)) {
      const truth = lookup(v.change, fields[suite]);
      targets.add(truth[fields[suite][0]].citations[0]);
      for (const round of rounds) {
        const chunk = jobs.filter(
          (j) => j.suite === suite && j.variant === variant && j.round === round
        );
        assert.equal(chunk.length, arms.length);
        const base = chunk.find((x) => x.arm === 'base');
        for (const job of chunk) {
          if (job.arm === 'repeat') {
            assert.equal(job.input, base.input);
            assert.notEqual(job.seed, base.seed);
          } else assert.equal(job.seed, base.seed);
        }
      }
    }
    assert.equal(targets.size, 6);
  }
});

test('Index is independent of selector, covers all rows and handles missing or ambiguous keys', () => {
  const { Q, ...docs } = cases.npm.variants.v1.change;
  assert.throws(() => indexRows({ Q, ...docs }));
  const index = indexRows(docs);
  assert.equal(index.split('\n').length, 3);
  for (const line of Object.values(docs).filter((x) => x.startsWith('LINK'))) {
    const entity = line.split(' | ')[1];
    const text = prompt({ suite: 'npm', variant: 'v1', arm: 'index-only' });
    assert.ok(text.includes(index) && index.includes(entity));
  }
  const simple = { A: 'LINK | author | book | year', B: 'DETAIL | book | title' };
  assert.equal(indexRows(simple), 'author | year [A] | title [A,B]');
  assert.match(indexRows({ A: simple.A }), /\? \[\]/);
  assert.match(indexRows({ ...simple, C: simple.B }), /\? \[\]/);
  assert.match(indexRows({ ...simple, C: simple.A }), /ambiguous/);
});

test('Reference scorer rejects insufficient evidence, wrong values and broken responses', () => {
  const expected = lookup(cases.iana.variants.v1.change, fields.iana);
  const answer = { fields: structuredClone(expected), proposed: [], reported: [] };
  const score = () => inspect(JSON.stringify(answer), expected);
  assert.ok(score().checks.country.ok);
  answer.fields.country.citations.pop();
  assert.ok(score().checks.country.exact && !score().checks.country.ok);
  answer.fields.code.value = 'wrong';
  assert.equal(score().checks.code.ok, false);
  answer.fields.code.value = null;
  assert.equal(score().checks.code.abstain, true);
  assert.equal(inspect('{', expected).valid, false);
});

test('Reject partial, duplicated and altered recordings', () => {
  const plan = readPlan();
  const bytes = readFileSync(new URL('q.jsonl', import.meta.url), 'utf8')
    .trim()
    .split('\n');
  assert.throws(() => parseRun('q', bytes.slice(1).join('\n'), plan));
  assert.throws(() => parseRun('q', [bytes[1], ...bytes.slice(1)].join('\n'), plan));
  const first = JSON.parse(bytes[0]);
  first.seed++;
  assert.throws(() => parseRun('q', [JSON.stringify(first), ...bytes.slice(1)].join('\n'), plan));
});

test('Archived responses reconcile with the direct lookup and both halves', () => {
  const { summary } = evaluate();
  assert.equal(summary.totals.answers, 720);
  assert.equal(summary.comparisons.length, 16);
  assert.equal(summary.comparisons.filter((c) => skills.includes(c.arm)).length, 12);
  assert.deepEqual(summary.discrepancies, []);
  for (const { full, main, reserved } of summary.comparisons) {
    assert.equal(full.net, full.correct.skill - full.correct.base);
    for (const k of ['total', 'gains', 'losses', 'eligible', 'net'])
      assert.equal(full[k], main[k] + reserved[k]);
    assert.equal(full.total, 60);
    if (full.decision.verdict === 'recommend') {
      assert.equal(full.losses, 0);
      assert.ok(full.decision.positive >= 4 && full.decision.gainVariants >= 2);
    }
  }
});

import { study } from '../../src/study.mjs';
import { sensitivity } from './diagnostic.mjs';

test('Mandatory omissions are resolved once and never need a second sensitivity adjustment', () => {
  const test = cases.npm;
  const pack = (missing) =>
    Object.fromEntries(
      Object.entries(test.variants).map(([v, item]) => {
        const response = {
          fields: Object.fromEntries(
            Object.entries(item.expect).map(([key, rule]) => [
              key,
              { value: rule.value, citations: missing ? [] : rule.support }
            ])
          ),
          proposed: [],
          reported: []
        };
        return [v, JSON.stringify(response)];
      })
    );
  const data = {
    caseId: test.id,
    rounds: rounds.map(() => ({ base: pack(true), repeat: pack(true), skill: pack(false) }))
  };
  const decision = study(test, data);
  assert.equal(decision.gains, 60);
  assert.deepEqual(sensitivity(decision), { applicable: false, verdict: 'recommend' });
  assert.equal(decision.decision.verdict, 'recommend');
  assert.ok(decision.rounds.every(r=>r.problems.length===0));
  data.rounds[0].skill.v1 = '{';
  const broken = study(test, data);
  assert.equal(sensitivity(broken).applicable, false);
  assert.equal(broken.decision.verdict, 'insufficient');
});

test('The secondary value-only breakdown reconciles with the frozen recordings', () => {
  const { summary: s } = evaluate();
  const baseline=JSON.parse(readFileSync(new URL('baseline.json',import.meta.url)));
  assert.equal(baseline.protocol,s.protocol);
  for(const [m,dataset] of Object.entries(s.dataset))assert.equal(dataset.sha256,baseline.sha256[m]);
  assert.equal(s.totals.fields, 1440);
  assert.equal(s.totals.omitted, 1163);
  assert.equal(s.byArm.base.valueOnly, 120);
  assert.equal(s.byArm['index-joins'].valueOnly, 195);
  const primary = s.comparisons.filter((c) => c.arm === 'index-joins');
  assert.ok(primary.every((c) => c.main.valueOnly.delta > 0 && c.reserved.valueOnly.delta > 0));
  assert.equal(primary.flatMap((c) => c.full.valueOnly.rounds).filter((r) => r.delta > 0).length, 19);
  for (const c of s.comparisons) {
    const { base, skill, gains, losses } = c.full.valueOnly;
    assert.equal(skill - base, gains - losses);
    assert.equal(skill, s.dataset[c.model].groups[c.suite].byArm[c.arm].valueOnly);
    const previous=baseline.verdicts[c.id];
    assert.equal(previous.decision.verdict,'insufficient');
    assert.equal(previous.sensitivity.applicable,true);
    assert.ok(previous.unresolvedSupport>0);
    assert.equal(c.full.unresolvedSupport,0);
    assert.deepEqual(c.full.correct,previous.correct);
    assert.equal(c.full.decision.verdict,previous.sensitivity.verdict);
    assert.equal(c.full.sensitivity.applicable,false);
    assert.equal(c.full.dimensions.accuracy.correct.skill,skill);
    assert.equal(c.full.dimensions.compliance.total,30);
  }
  assert.deepEqual(
    s.comparisons.filter((c) => c.full.decision.verdict === 'recommend').map((c) => c.id),
    ['q-npm-index-only']
  );
});
