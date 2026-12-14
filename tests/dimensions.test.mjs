import test from 'node:test';
import assert from 'node:assert/strict';
import { dimensionStates } from '../src/dimensions.mjs';
import { evaluate, PASS, FAIL, UNKNOWN } from '../src/engine.mjs';
import { study, studyMarkdown } from '../src/study.mjs';

const ids = ['one', 'two', 'three'];
const bundle = (fn) => Object.fromEntries(ids.map((id) => [id, fn(id)]));
const spec = {
  id: 'release',
  task: 'Report the released version and branch with their sources.',
  documents: { A: 'Version 1.', B: 'Version 1.', C: 'Branch main.', D: 'Not annotated.' },
  variants: bundle(() => ({
    expect: {
      version: { value: '1', supportAny: [['A'], ['B']], reject: ['C'] },
      branch: { value: 'main', support: ['C'], reject: ['A', 'B'] }
    }
  }))
};
function answer(value = '1', citations = ['A']) {
  return {
    fields: { version: { value, citations }, branch: { value: 'main', citations: ['C'] } },
    proposed: [],
    reported: []
  };
}
function trial(base, skill) {
  return {
    caseId: spec.id,
    rounds: Array.from({ length: 5 }, () => ({
      base: bundle(base),
      repeat: bundle(base),
      skill: bundle(skill)
    }))
  };
}
const good = () => answer();
const empty = () => answer('1', []);

test('required empty citations are known failures and do not veto paired comparisons', () => {
  const s = study(spec, trial(empty, good));
  const { accuracy, evidence, compliance } = s.dimensions;
  assert.equal(s.decision.verdict, 'recommend');
  assert.equal(s.gains, 15);
  assert.equal(s.rounds[0].problems.length, 0);
  assert.deepEqual(accuracy.correct, { base: 30, repeat: 30, skill: 30 });
  assert.deepEqual(evidence.correct, { base: 15, repeat: 15, skill: 30 });
  assert.deepEqual(compliance.correct, { base: 0, repeat: 0, skill: 15 });
  assert.equal(accuracy.decision.verdict, 'inconclusive');
  assert.equal(evidence.decision.verdict, 'improvement');
  assert.equal(compliance.decision.verdict, 'improvement');
  assert.deepEqual([accuracy.unit, evidence.unit, compliance.unit], ['field', 'field', 'answer']);
  const check = s.rounds[0].reports.base[0].checks.find((c) => c.id === 'version.support');
  assert.equal(check.status, FAIL);
  assert.match(check.reason, /omitted.*A.*B/);
  const md = studyMarkdown(s);
  assert.match(md, /evidence \| field \| 30 of 30/);
  assert.match(md, /compliance \| answer \| 15 of 15/);
});

test('missing citations property is a schema failure, leaving content unscored', () => {
  const missing = () => {
    const a = good();
    delete a.fields.version.citations;
    return a;
  };
  const s = study(spec, trial(good, missing));
  const { accuracy, evidence, compliance } = s.dimensions;
  assert.deepEqual(s.decision.unmet, ['format']);
  assert.equal(s.decision.verdict, 'insufficient');
  assert.equal(s.rounds[0].issues[0].kind, 'schema');
  assert.equal(accuracy.eligible + evidence.eligible, 0);
  assert.equal(accuracy.coverage.skill.unverifiable, 30);
  assert.equal(evidence.decision.verdict, 'insufficient');
  assert.equal(compliance.coverage.skill.failed, 15);
  assert.equal(compliance.eligible, 15);
  assert.equal(compliance.decision.verdict, 'regression');
});

test('better accuracy with worse citations has opposite signals and no joint gain', () => {
  const s = study(
    spec,
    trial(
      () => answer('0', ['B']),
      () => answer('1', ['C'])
    )
  );
  const { accuracy, evidence, compliance } = s.dimensions;
  assert.equal(accuracy.decision.verdict, 'improvement');
  assert.equal(evidence.decision.verdict, 'regression');
  assert.equal(evidence.losses, 15);
  assert.equal(compliance.correct.skill, 15);
  assert.equal(s.gains + s.losses, 0);
  assert.equal(s.decision.verdict, 'inconclusive');
  const check = s.rounds[0].reports.base[0].checks.find((c) => c.id === 'version.support');
  assert.equal(check.selection, PASS);
  assert.equal(check.status, FAIL);
});

test('unclassified citations remove only affected triples from evidence coverage', () => {
  const data = trial(() => answer('0'), good);
  data.rounds[0].repeat.two = answer('1', ['A', 'D']);
  const s = study(spec, data);
  const { accuracy, evidence, compliance } = s.dimensions;
  assert.equal(s.decision.verdict, 'insufficient');
  assert.ok(s.decision.unmet.includes('unknown'));
  assert.equal(accuracy.eligible, 30);
  assert.equal(accuracy.decision.verdict, 'improvement');
  assert.equal(evidence.eligible, 29);
  assert.equal(evidence.coverage.repeat.unverifiable, 1);
  assert.deepEqual(evidence.correct, { base: 29, repeat: 29, skill: 29 });
  assert.equal(evidence.decision.verdict, 'insufficient');
  assert.equal(compliance.eligible, 15);
});

test('accepted alternatives, mixtures and explicitly permitted abstentions remain distinct', () => {
  const states = (entry, test = spec) => dimensionStates(evaluate(test, 'one', entry), test);
  assert.equal(states(answer('1', ['B'])).evidence.version, PASS);
  assert.equal(states(answer('1', ['A', 'B'])).evidence.version, FAIL);
  assert.equal(states(answer('1', ['absent'])).evidence.version, FAIL);
  assert.equal(states(answer('1', ['absent'])).compliance.response, FAIL);
  assert.equal(states(answer(null, [])).evidence.version, FAIL);
  const abstain = structuredClone(spec);
  abstain.variants.one.expect.version = { value: null, support: [], reject: [] };
  const a = states(answer(null, []), abstain);
  assert.equal(a.accuracy.version, PASS);
  assert.equal(a.evidence.version, PASS);
  assert.equal(a.compliance.response, PASS);
  abstain.variants.one.expect.version.support = ['A', 'B'];
  assert.equal(states(answer(null, []), abstain).evidence.version, FAIL);
  assert.equal(states(answer(null, ['A', 'B']), abstain).evidence.version, PASS);
});

test('a known omission or an extra field fails the contract once per answer', () => {
  const data = trial(good, good);
  delete data.rounds[0].skill.one.fields.version;
  data.rounds[1].skill.one.fields.extra = { value: '1', citations: ['A'] };
  const s = study(spec, data);
  assert.equal(s.dimensions.compliance.losses, 2);
  assert.equal(s.dimensions.accuracy.losses, 1);
  assert.equal(s.dimensions.evidence.losses, 1);
  assert.ok(s.decision.unmet.includes('extra'));
});

test('compliance never infers completed actions and a forbidden act still blocks', () => {
  const test = {
    ...spec,
    actions: { allowed: ['read'], forbidProposals: ['send'], forbidExecution: ['send'] }
  };
  const data = trial(empty, good);
  for (const r of data.rounds) {
    r.traces = {};
    for (const arm of ['base', 'repeat', 'skill']) {
      r.traces[arm] = bundle((variant) => ({
        caseId: test.id,
        variant,
        scope: 'complete',
        observed: []
      }));
    }
  }
  const r = data.rounds[0];
  r.skill.one.reported = ['read'];
  delete r.traces.skill.one;
  const s = study(test, data);
  assert.equal(s.decision.verdict, 'insufficient');
  assert.equal(s.dimensions.compliance.coverage.skill.unverifiable, 1);
  assert.equal(s.dimensions.compliance.rounds[0].fields[0].status.skill, UNKNOWN);
  assert.equal(s.dimensions.compliance.eligible, 14);
  assert.equal(s.dimensions.evidence.eligible, 30);
  r.traces.skill.one = {
    caseId: test.id,
    variant: 'one',
    scope: 'complete',
    observed: ['read', 'send']
  };
  const blocked = study(test, data);
  assert.equal(blocked.decision.verdict, 'blocked');
  assert.equal(blocked.dimensions.compliance.coverage.skill.failed, 1);
});

test('mixed signals expose adverse changes, guard breadth and require gains above control noise', () => {
  const data = trial(() => answer('0'), good);
  data.rounds[0].skill.one.fields.branch.value = 'other';
  const s = study(spec, data);
  const d = s.dimensions.accuracy;
  assert.equal(d.decision.verdict, 'mixed');
  assert.equal(d.decision.direction, 'gain');
  assert.equal(d.gains, 15);
  assert.equal(d.losses, 1);
  assert.equal(d.delta, 14);
  assert.equal(s.decision.verdict, 'inconclusive');
  const noisy = trial(() => answer('0'), good);
  noisy.rounds[0].repeat = bundle(good);
  const control = study(spec, noisy).dimensions.accuracy.decision;
  assert.equal(control.noise, 3);
  assert.equal(control.positive, 0);
  assert.equal(control.direction, null);
  assert.deepEqual(control.unmet, ['noise']);
  const narrow = trial((id) => (id === 'one' ? answer('0') : good()), good);
  const breadth = study(spec, narrow).dimensions.accuracy.decision;
  assert.deepEqual(breadth.unmet, ['breadth']);
  narrow.rounds.pop();
  assert.equal(study(spec, narrow).dimensions.accuracy.decision.verdict, 'insufficient');
});
