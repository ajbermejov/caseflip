import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { study } from '../../src/study.mjs';
import { digest } from '../../src/repeat.mjs';
import {
  design,
  arms,
  candidates,
  modelInfo,
  fields,
  skills,
  suites,
  rounds,
  bodies
} from './design.mjs';
import { lookup, inspect, metrics } from './reference.mjs';
import { sensitivity } from './diagnostic.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const models = Object.keys(modelInfo);
export const original = fileURLToPath(new URL('.', import.meta.url));
export function readPlan() {
  const bytes = read('plan.json');
  assert.equal(digest(bytes), '30fc36c013608b6149ec72b69c514cc9e036ef99991186784943433f12645eba');
  const plan = JSON.parse(bytes);
  assert.deepEqual(design(), plan);
  return plan;
}

export function parseRun(model, bytes, plan) {
  const recorded = bytes
    .trim()
    .split('\n')
    .map((s) => JSON.parse(s));
  const byId = new Map(recorded.map((r) => [r.id, r]));
  assert.equal(recorded.length, plan.jobs.length);
  assert.equal(byId.size, recorded.length, 'Duplicate IDs');
  const items = plan.jobs.map((job) => {
    const raw = byId.get(job.id);
    assert.ok(
      raw && raw.model === model && raw.input === job.input && raw.seed === job.seed,
      'Unexpected input for ' + job.id
    );
    assert.ok(
      typeof raw.raw === 'string' &&
        Number.isFinite(Date.parse(raw.at)) &&
        raw.ms >= 0 &&
        raw.tokens >= 0 &&
        raw.promptTokens > 0
    );
    const v = plan.cases[job.suite].variants[job.variant];
    const truth = lookup(v.change, fields[job.suite]);
    for (const [k, e] of Object.entries(truth)) {
      assert.equal(e.value, v.expect[k].value);
      assert.deepEqual(e.citations, v.expect[k].support);
    }
    return { ...job, ...raw, ...inspect(raw.raw, truth) };
  });
  const lastMain = Math.max(...items.filter((x) => x.split === 'main').map((x) => Date.parse(x.at)));
  const firstReserved = Math.min(
    ...items.filter((x) => x.split === 'reserved').map((x) => Date.parse(x.at))
  );
  assert.ok(lastMain <= firstReserved);
  return items;
}

const by = (keys, fn) => Object.fromEntries(keys.map((k) => [k, fn(k)]));
const minus = (a, b) => a - b;
function block(suite, arm, rows, keys, plan, errors) {
  const test = { ...plan.cases[suite], variants: by(keys, (k) => plan.cases[suite].variants[k]) };
  const source = { base: 'base', repeat: 'repeat', skill: arm };
  const get = (n, v, a) => rows.get([suite, v, n, source[a]].join('/'));
  const data = {
    caseId: suite,
    skillHash: digest(
      (bodies[arm] ?? '') +
        (arm.startsWith('index-') ? read('skills/index-joins/scripts/index.mjs') : '')
    ),
    rounds: rounds.map((n) => by(Object.keys(source), (a) => by(keys, (v) => get(n, v, a).raw)))
  };
  const s = study(test, data);
  const values = s.rounds.map((r) => {
    const items = r.fields
      .filter((f) => f.eligible)
      .map((f) =>
        by(Object.keys(source), (a) => Number(get(r.round, f.variant, a).checks[f.key].exact))
      );
    const correct = by(Object.keys(source), (a) => items.reduce((sum, z) => sum + z[a], 0));
    const changes = items.map((z) => z.skill - z.base);
    return {
      ...correct,
      matched: items.length,
      delta: correct.skill - correct.base,
      control: correct.repeat - correct.base,
      gains: changes.filter((x) => x === 1).length,
      losses: changes.filter((x) => x === -1).length
    };
  });
  const valueOnly = by(Object.keys(values[0]), (k) => values.reduce((sum, r) => sum + r[k], 0));
  for (const r of s.rounds)
    for (const f of r.fields) {
      for (const [a, actual] of Object.entries(f.status)) {
        const item = get(r.round, f.variant, a);
        const accepted = r.reports[a][keys.indexOf(f.variant)].format.kind === 'valid';
        const expected = item.checks[f.key]?.ok ? 'verified' : 'failed';
        if (item.valid !== accepted || (item.valid && expected !== actual)) {
          errors.set(item.model + '/' + item.id + '/' + f.key, {
            model: item.model,
            id: item.id,
            key: f.key,
            expected: item.valid ? expected : 'invalid',
            actual: accepted ? actual : 'invalid'
          });
        }
      }
    }
  const summary = {
    dimensions: by(Object.keys(s.dimensions), (k) => {
      const { rounds, ...rest } = s.dimensions[k];
      return { ...rest, rounds: rounds.map(({ fields, ...totals }) => totals) };
    }),
    decision: s.decision,
    valueOnly: { ...valueOnly, rounds: values },
    sensitivity: sensitivity(s),
    correct: s.correct,
    total: s.total,
    eligible: s.eligible,
    gains: s.gains,
    losses: s.losses,
    net: s.gains - s.losses,
    controlChanges: s.controlChanges,
    unresolvedSupport: s.rounds
      .flatMap((r) => r.problems)
      .filter((p) => p.id.endsWith('.support') && p.status === 'unverifiable').length,
    invalidAnswers: s.rounds.flatMap((r) => r.issues).length,
    rounds: s.rounds.map((r) => ({ delta: r.delta, control: r.control, eligible: r.eligible })),
    variants: by(keys, (k) => {
      const list = s.rounds.map((r) =>
        r.fields.filter((f) => f.variant === k && f.eligible).reduce((n, f) => n + f.delta, 0)
      );
      return { target: test.variants[k].change.Q, net: list.reduce((n, x) => n + x, 0), rounds: list };
    })
  };
  return { test, study: s, summary };
}

function ablation(items, rows) {
  const paired = items
    .filter((x) => x.arm === 'index-joins')
    .map((x) => [x, rows.get(x.id.replace(/index-joins$/, 'index-only'))])
    .filter((p) => p.every((r) => r.valid));
  const diffs = paired.flatMap(([a, b]) =>
    Object.keys(a.checks).map((k) => minus(a.checks[k].ok, b.checks[k].ok))
  );
  return {
    matched: diffs.length,
    gains: diffs.filter((d) => d === 1).length,
    losses: diffs.filter((d) => d === -1).length,
    net: diffs.reduce((n, x) => n + x, 0)
  };
}

export function evaluate(dir = original) {
  const plan = readPlan();
  const dataset = {},
    trials = [],
    comparisons = [],
    errors = new Map(),
    all = [];
  for (const model of models) {
    const bytes = readFileSync(join(dir, model + '.jsonl'), 'utf8');
    if (dir === original)
      assert.equal(digest(bytes), JSON.parse(read('receipts.json'))[model], 'Changed recording');
    const items = parseRun(model, bytes, plan);
    all.push(...items);
    const rows = new Map(items.map((x) => [x.id, x]));
    const start = Math.min(...items.map((x) => Date.parse(x.at)));
    const end = Math.max(...items.map((x) => Date.parse(x.at) + x.ms));
    // Measure the union of completed request intervals without double counting parallel slots.
    let activeMs = 0,
      cursor = start;
    const gaps = [];
    for (const x of [...items].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
      const t = Date.parse(x.at);
      if (t - cursor > 1000) gaps.push({ ms: t - cursor, resumedAt: x.at });
      activeMs += Math.max(0, t + x.ms - Math.max(cursor, t));
      cursor = Math.max(cursor, t + x.ms);
    }
    const groups = {};
    dataset[model] = {
      name: modelInfo[model].name,
      sha256: digest(bytes),
      start: new Date(start).toISOString(),
      elapsedMs: end - start,
      activeMs,
      gaps,
      totals: metrics(items),
      groups
    };
    for (const suite of suites) {
      const group = items.filter((x) => x.suite === suite);
      const variants = Object.keys(plan.cases[suite].variants);
      groups[suite] = {
        byArm: by(arms, (arm) => metrics(group.filter((x) => x.arm === arm))),
        ablation: by(['full', 'main', 'reserved'], (phase) =>
          ablation(
            group.filter((x) => phase === 'full' || x.split === phase),
            rows
          )
        )
      };
      for (const arm of candidates) {
        const id = [model, suite, arm].join('-');
        const full = block(suite, arm, rows, variants, plan, errors);
        const main = block(suite, arm, rows, variants.slice(0, 3), plan, errors).summary;
        const reserved = block(suite, arm, rows, variants.slice(3), plan, errors).summary;
        comparisons.push({ id, model, suite, arm, full: full.summary, main, reserved });
        trials.push({ id, test: full.test, study: full.study });
      }
    }
  }
  const consistent = by(skills, (arm) => {
    const set = comparisons.filter((c) => c.arm === arm);
    assert.equal(set.length, 4);
    return {
      recommend: set.every(
        (c) => c.full.decision.verdict === 'recommend' && c.main.net > 0 && c.reserved.net > 0
      ),
      deterioration: set.every(
        (c) => c.full.decision.verdict === 'deterioration' && c.main.net < 0 && c.reserved.net < 0
      )
    };
  });
  const addedText = models.every((m) =>
    suites.every((s) => ['main', 'reserved'].every((p) => dataset[m].groups[s].ablation[p].net > 0))
  );
  return {
    trials,
    recordings: all,
    summary: {
      protocol: 'd897066',
      archived: dir === original,
      totals: metrics(all),
      byArm: by(arms, (a) => metrics(all.filter((x) => x.arm === a))),
      dataset,
      comparisons,
      consistent,
      addedText,
      discrepancies: [...errors.values()]
    }
  };
}
