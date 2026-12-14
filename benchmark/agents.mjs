import { parseArgs } from 'node:util';
import { compare } from '../src/engine.mjs';
import { load } from '../src/examples.mjs';
import { check } from '../src/schema.mjs';

const usage = 'node benchmark/agents.mjs [--iterations N] [--warmup N] [--json]';

function inputs() {
  return ['release', 'dossier', 'meeting', 'timezone'].map((id) => {
    const read = (file) => load(new URL(`../examples/${id}/${file}.json`, import.meta.url));
    const [before, after] = id === 'timezone' ? ['before', 'after'] : ['without', 'with'];
    return { test: read('case'), before: read(before), after: read(after) };
  });
}

function distribution(samples) {
  const n = samples.length;
  if (!n) return { median: null, p95: null };
  samples.sort((a, b) => a - b);
  const median = (samples[Math.floor((n - 1) / 2)] + samples[Math.floor(n / 2)]) / 2;
  return { median, p95: samples[Math.ceil(n * 0.95) - 1] };
}

function counters() {
  return {
    modelCalls: 0,
    costUsd: 0,
    coverage: { total: 0, verified: 0, failed: 0, unverifiable: 0, resolved: 0, ratio: null }
  };
}

function add(target, entry) {
  target.modelCalls += entry.modelCalls;
  target.costUsd += entry.costUsd;
  const c = target.coverage;
  for (const key of ['total', 'verified', 'failed', 'unverifiable', 'resolved']) {
    c[key] += entry.coverage[key];
  }
  c.ratio = c.total ? c.resolved / c.total : null;
}

function benchmark(iterations, warmup) {
  const cases = inputs();
  const variants = cases.reduce((sum, { test }) => sum + Object.keys(test.variants).length, 0);
  const batch = () => cases.map(({ test, before, after }) => compare(test, before, after));
  const totals = counters();
  const wall = [],
    agents = new Map();
  for (let i = 0; i < warmup; i++) batch();
  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    const results = batch();
    wall.push(performance.now() - start);

    // Keep aggregation outside the batch timer. Only count each answer once overall.
    for (const { before, after } of results) {
      for (const { orchestration: run } of [...before, ...after]) {
        check(run?.mode === 'local-rules', 'Expected a local orchestration trace');
        add(totals, run);
        for (const agent of run.agents) {
          const { id, state, elapsedMs } = agent;
          if (!agents.has(id)) agents.set(id, { id, samples: [], skipped: 0, ...counters() });
          const row = agents.get(id);
          if (state === 'skipped') row.skipped++;
          else {
            check(
              state === 'ran' && Number.isFinite(elapsedMs) && elapsedMs >= 0,
              'Invalid timing for ' + id
            );
            row.samples.push(elapsedMs);
          }
          add(row, agent);
        }
      }
    }
  }
  return {
    mode: 'local-rules',
    synthetic: true,
    node: process.version,
    warmup,
    iterations,
    cases: cases.map(({ test }) => test.id),
    variantsPerBatch: variants,
    evaluations: variants * 2 * iterations,
    wallMs: distribution(wall),
    ...totals,
    agents: [...agents.values()].map(({ samples, ...row }) => ({
      ...row,
      ran: samples.length,
      elapsedMs: distribution(samples)
    }))
  };
}

function print(result) {
  const { iterations, warmup, evaluations, wallMs, modelCalls, costUsd, coverage, agents } = result;
  const ms = (x) => (x === null ? 'n/a' : x.toFixed(5));
  const fraction = (c) => (c.total ? `${c.resolved}/${c.total}` : 'n/a');
  console.log(
    `Synthetic local replay · ${warmup} warmup + ${iterations} measured batches · ${evaluations} measured answers`
  );
  console.log(`Batch wall time (ms) · median ${ms(wallMs.median)} · p95 ${ms(wallMs.p95)}`);
  console.log(
    `Model calls ${modelCalls} · direct API cost USD ${costUsd} · checks resolved ${fraction(coverage)}\n`
  );
  console.log('Agent             Ran   Skipped   Median ms      p95 ms   Resolved/total');
  for (const row of agents) {
    console.log(
      row.id.padEnd(13) +
        String(row.ran).padStart(8) +
        String(row.skipped).padStart(10) +
        ms(row.elapsedMs.median).padStart(12) +
        ms(row.elapsedMs.p95).padStart(12) +
        '   ' +
        fraction(row.coverage)
    );
  }
  console.log('Orchestrator time includes the other stages. Resolved checks include failures.');
}

try {
  const { values } = parseArgs({
    options: {
      iterations: { type: 'string', default: '100' },
      warmup: { type: 'string', default: '10' },
      json: { type: 'boolean' },
      help: { type: 'boolean' }
    }
  });
  if (values.help) console.log(usage);
  else {
    for (const key of ['iterations', 'warmup']) {
      check(
        /^\d+$/.test(values[key]) && Number.isSafeInteger(Number(values[key])),
        'Invalid --' + key
      );
    }
    check(Number(values.iterations) > 0, '--iterations must be positive');
    const result = benchmark(Number(values.iterations), Number(values.warmup));
    if (values.json) console.log(JSON.stringify(result, null, 2));
    else print(result);
  }
} catch (error) {
  console.error(error.message + '\n' + usage);
  process.exitCode = 3;
}
