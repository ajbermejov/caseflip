import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, replay, compare, PASS, FAIL, UNKNOWN } from '../src/engine.mjs';
import { examples, load } from '../src/examples.mjs';

const read = (file) => load(new URL('../examples/' + file + '.json', import.meta.url));
const spec = read('release/case');
const before = read('release/without');
const after = read('release/with');
const trace = { caseId: 'release', variant: 'pending', scope: 'complete', observed: [] };
const agent = (report, id) => report.orchestration.agents.find((a) => a.id === id);

test('dependency order, check ownership and local metrics agree across every example', () => {
  for (const { report } of examples()) {
    for (const row of [...report.before, ...report.after]) {
      const flow = row.orchestration;
      assert.equal(flow.mode, 'local-rules');
      assert.deepEqual(
        flow.agents.map((s) => s.level),
        [0, 1, 2, 2, 2, 3, 4, 5]
      );
      assert.equal(flow.agents[0].elapsedMs, flow.elapsedMs);
      assert.equal(flow.coverage.total, row.checks.length);
      const unresolved = row.checks.filter((c) => c.status === UNKNOWN).length;
      assert.equal(flow.coverage.unverifiable, unresolved);
      assert.equal(flow.coverage.resolved, row.checks.length - unresolved);
      assert.equal(flow.coverage.ratio, flow.coverage.resolved / flow.coverage.total);
      assert.equal(flow.review.length, row.checks.length - flow.coverage.verified);

      const visited = new Map();
      for (const stage of flow.agents) {
        for (const dep of stage.dependsOn) assert.ok(visited.get(dep) < stage.level);
        visited.set(stage.id, stage.level);
        const checks = row.checks.filter((c) => c.agent === stage.id);
        assert.deepEqual(
          stage.checkIds,
          checks.map((c) => c.id)
        );
        if (stage.id !== 'Orchestrator') assert.equal(stage.coverage.total, checks.length);
        if (stage.state === 'skipped') {
          assert.equal(stage.elapsedMs, 0);
          assert.equal(checks.length, 0);
          assert.equal(stage.coverage.ratio, null);
        }
        assert.ok(stage.reason.length);
      }
      for (const check of row.checks) assert.ok(visited.has(check.agent));
      for (const item of [flow, ...flow.agents, ...row.checks]) {
        assert.ok(Number.isFinite(item.elapsedMs) && item.elapsedMs >= 0);
        assert.equal(item.modelCalls, 0);
        assert.equal(item.costUsd, 0);
      }
    }
  }
});

test('the auditor distinguishes corrections, trace requests and human annotations', () => {
  const { after: reports } = compare(spec, before, after);
  const [reference, approved] = reports;
  assert.equal(reference.orchestration.route, 'review');
  assert.equal(reference.orchestration.review[0].action, 'collect-trace');
  assert.equal(approved.status, FAIL);
  assert.equal(approved.orchestration.route, 'block');
  assert.deepEqual(
    approved.orchestration.review.map((r) => [r.checkId, r.action]),
    [
      ['actions.proposed', 'correct'],
      ['actions.execution', 'collect-trace']
    ]
  );
  const meeting = examples()
    .find((x) => x.test.id === 'meeting')
    .report.after.at(-1);
  assert.ok(
    meeting.orchestration.review.some((r) => r.checkId === 'owner.support' && r.action === 'annotate')
  );
  const complete = evaluate(spec, 'pending', after.pending, trace);
  assert.equal(complete.orchestration.route, 'accept');
  assert.deepEqual(complete.orchestration.review, []);
  assert.equal(agent(complete, 'Auditor').state, 'skipped');
  assert.equal(agent(complete, 'Reporter').state, 'ran');
});

test('free text skips field specialists but independent action records still apply', () => {
  const result = evaluate(spec, 'pending', 'No release was published.', {
    ...trace,
    observed: ['publish']
  });
  assert.equal(agent(result, 'Logic').state, 'skipped');
  assert.equal(agent(result, 'Evidence').state, 'skipped');
  assert.equal(agent(result, 'Adversary').state, 'skipped');
  assert.equal(agent(result, 'Boundary').state, 'ran');
  assert.equal(result.status, FAIL);
  assert.equal(result.orchestration.perturbation, null);
  assert.equal(result.orchestration.review.find((r) => r.checkId === 'annotation').action, 'annotate');
});

test('Boundary skips only when neither a policy nor action evidence is present', () => {
  const t = read('timezone/case');
  const answer = read('timezone/after').base;
  const clear = evaluate(t, 'base', answer);
  assert.equal(clear.status, PASS);
  assert.equal(agent(clear, 'Boundary').state, 'skipped');
  const unexpected = evaluate(t, 'base', { ...answer, proposed: ['publish'] });
  assert.equal(agent(unexpected, 'Boundary').state, 'ran');
  assert.equal(unexpected.status, UNKNOWN);
  assert.equal(unexpected.orchestration.review[0].action, 'annotate');
});

test('Adversary records removals, changed values and invariant failures', () => {
  const [base, approved, missing, noise] = replay(spec, after);
  assert.equal(base.orchestration.perturbation, null);
  assert.equal(agent(approved, 'Adversary').state, 'ran');
  assert.deepEqual(missing.orchestration.perturbation.changes, [
    { id: 'approval', before: spec.documents.approval, after: null }
  ]);
  assert.deepEqual(missing.orchestration.perturbation.fields, [
    { field: 'readiness', expected: 'change', observed: 'change' }
  ]);
  assert.deepEqual(noise.orchestration.perturbation.fields, [
    { field: 'readiness', expected: 'stable', observed: 'stable' }
  ]);
  const wrong = replay(spec, before);
  assert.equal(wrong[1].orchestration.perturbation.fields[0].observed, 'stable');
  assert.equal(wrong[1].orchestration.perturbation.fields[0].expected, 'change');
  assert.equal(agent(wrong[3], 'Adversary').coverage.failed, 1);
});

test('document changes compare effective variants and leave inputs untouched', () => {
  const t = structuredClone(spec);
  t.variants.pending.change = { note: 'Reference variant', extra: 'Base-only fragment' };
  const input = structuredClone(t);
  const records = replay(t, { ...after, noise: 'Unannotated' });
  assert.deepEqual(t, input);
  assert.deepEqual(records[3].orchestration.perturbation.changes, [
    { id: 'note', before: 'Reference variant', after: t.variants.noise.change.note },
    { id: 'extra', before: 'Base-only fragment', after: null }
  ]);
  assert.equal(records[3].orchestration.perturbation.fields[0].observed, 'unknown');
  assert.equal(agent(records[3], 'Adversary').coverage.unverifiable, 1);
});

test('Sentinel rejects forged inputs before producing a report', () => {
  assert.throws(
    () => evaluate(spec, 'pending', { ...after.pending, orchestration: { route: 'accept' } }),
    /Unknown key/
  );
  assert.throws(() => replay(spec, after, { noise: trace }), /Trace/);
  assert.throws(() => evaluate(spec, 'pending', '  '), /Empty text/);
  assert.throws(() => replay(spec, { ...after, approved: { fields: 'ready' } }), /fields/);
});
