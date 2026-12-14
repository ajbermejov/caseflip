import { performance } from 'node:perf_hooks';
import { PASS, coverage } from './agents/results.mjs';
import { sentinel, validateBundle } from './agents/sentinel.mjs';
import { logic } from './agents/logic.mjs';
import { evidence } from './agents/evidence.mjs';
import { boundary } from './agents/boundary.mjs';
import { adversary } from './agents/adversary.mjs';
import { auditor } from './agents/auditor.mjs';
import { reporter } from './agents/reporter.mjs';

// A dependency means the upstream stage has settled, including an explicit skip.
// Same-level rules are independent but run synchronously to avoid worker startup.
const malformed = (format) => format && !['valid', 'text'].includes(format.kind);
const stages = {
  Sentinel: { dependsOn: ['Orchestrator'], run: sentinel },
  Logic: {
    dependsOn: ['Sentinel'],
    run: logic,
    skip: (ctx) =>
      ctx.free && (malformed(ctx.format) ? 'Invalid answer format.' : 'Free text requires annotation.')
  },
  Evidence: {
    dependsOn: ['Sentinel'],
    run: evidence,
    skip: (ctx) => !ctx.fields.some((f) => f.response) && 'No annotated field to inspect.'
  },
  Boundary: {
    dependsOn: ['Sentinel'],
    run: boundary,
    skip: ({ test, answer, trace, format }) =>
      (malformed(format) && !trace && 'Invalid answer format.') ||
      (!(test.actions || answer.proposed?.length || answer.reported?.length || trace?.observed.length) &&
        'No policy or actions to check.')
  },
  Adversary: {
    dependsOn: ['Logic', 'Evidence', 'Boundary'],
    run: adversary,
    skip: (ctx) =>
      ((malformed(ctx.format) || malformed(ctx.base?.format)) && 'Invalid answer format.') ||
      (!ctx.base && (ctx.bundle ? 'Reference variant.' : 'Single answer without a pair.'))
  },
  Auditor: {
    dependsOn: ['Adversary'],
    run: auditor,
    skip: (ctx) => ctx.checks.every((c) => c.status === PASS) && 'No failure or unresolved evidence.'
  },
  Reporter: { dependsOn: ['Auditor'], run: reporter }
};

// Resolve the graph once. User data cannot select or inject stages.
function compile(graph) {
  const levels = new Map([['Orchestrator', 0]]);
  const pending = new Set(Object.keys(graph));
  const order = [];
  while (pending.size) {
    const id = [...pending].find((k) => graph[k].dependsOn.every((dep) => levels.has(dep)));
    if (!id) throw new Error('Unresolvable agent dependencies');
    const { dependsOn } = graph[id];
    const level = Math.max(...dependsOn.map((dep) => levels.get(dep))) + 1;
    levels.set(id, level);
    pending.delete(id);
    order.push({ id, level, ...graph[id] });
  }
  return order;
}
const plan = compile(stages);

// Only rules execute here. Cost accounts for model charges, not hardware.
const local = { modelCalls: 0, costUsd: 0 };
// Keep sub-millisecond checks legible in JSON without rounding to whole milliseconds.
const since = (start) => Math.round((performance.now() - start) * 1e6) / 1e6;

function run(ctx, sharedMs = 0) {
  const start = performance.now();
  ctx.checks = [];
  ctx.review = [];
  ctx.perturbation = null;
  const agents = [];
  for (const stage of plan) {
    const { id, level, dependsOn } = stage;
    const skip = stage.skip?.(ctx);
    const rows = [];
    function assess(checkId, verify) {
      const begin = performance.now();
      const verdict = verify();
      const elapsedMs = since(begin);
      const row = { id: checkId, ...verdict, agent: id, elapsedMs, ...local };
      rows.push(row);
      ctx.checks.push(row);
      return row;
    }
    const begin = performance.now();
    const reason = skip || stage.run(ctx, assess);
    const elapsedMs = skip ? 0 : since(begin - (id === 'Sentinel' ? sharedMs : 0));
    agents.push({
      id,
      level,
      dependsOn: [...dependsOn],
      state: skip ? 'skipped' : 'ran',
      reason,
      elapsedMs,
      ...local,
      checkIds: rows.map((row) => row.id),
      coverage: coverage(rows)
    });
  }
  const metrics = coverage(ctx.checks);
  const elapsedMs = since(start - sharedMs);
  agents.unshift({
    id: 'Orchestrator',
    level: 0,
    dependsOn: [],
    state: 'ran',
    reason: 'Scheduled local rules in dependency order.',
    elapsedMs,
    ...local,
    coverage: metrics,
    checkIds: []
  });
  const orchestration = {
    mode: 'local-rules',
    elapsedMs,
    ...local,
    coverage: metrics,
    route: ctx.route,
    review: ctx.review,
    agents,
    perturbation: ctx.perturbation
  };
  return { ...ctx.report, orchestration };
}

export function evaluate(test, name, answer, trace, format) {
  return run({ test, name, answer, trace, format });
}

export function replay(test, answers, traces = {}, formats = {}) {
  const begin = performance.now();
  const names = validateBundle(test, answers, traces);
  const sharedMs = performance.now() - begin;
  let base;
  return names.map((name, i) => {
    const trace = Object.hasOwn(traces, name) ? traces[name] : undefined;
    const ctx = {
      test,
      name,
      answer: answers[name],
      trace,
      base,
      bundle: true,
      format: Object.hasOwn(formats, name) ? formats[name] : undefined
    };
    // Assign shared validation to Sentinel on the reference variant just once.
    const report = run(ctx, i === 0 ? sharedMs : 0);
    if (i === 0) {
      base = {
        name,
        format: ctx.format,
        docs: ctx.docs,
        rules: ctx.rules,
        answers: new Map(ctx.fields.map((f) => [f.key, f.response?.value]))
      };
    }
    return report;
  });
}
