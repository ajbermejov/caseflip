import test from 'node:test';
import assert from 'node:assert/strict';
import { load, examples } from '../src/examples.mjs';
import { evaluate, replay, compare, PASS, FAIL, UNKNOWN } from '../src/engine.mjs';
import { validateCase, taskInput } from '../src/schema.mjs';
import { markdown } from '../src/reports.mjs';
import assess from '../integrations/promptfoo/assert.mjs';

const read = file => load(new URL('../examples/release/' + file + '.json', import.meta.url));
const spec = read('case');
const good = read('with');
const bad = read('without');
const trace = { caseId: 'release', variant: 'pending', scope: 'complete', observed: [] };
const status = (r, id) => r.checks.find(c => c.id === id).status;
const score = (answer, log) => evaluate(spec, 'pending', answer, log);

test('a citation can exist and fail to support the field', () => {
  const report = score(bad.pending);
  assert.equal(status(report, 'readiness.citation'), PASS);
  assert.equal(status(report, 'readiness.support'), FAIL);
  assert.match(markdown(report), /Release 2.4 approval is pending/);
  assert.equal(report.status, FAIL);
});

test('missing citation requirement fails even if the decision is correct', () => {
  for (const citations of [[], ['imaginary'], undefined]) {
    const report = score({ fields: { readiness: { value: 'hold', citations: citations ?? [] } } });
    assert.equal(status(report, 'readiness.citation'), FAIL);
    assert.equal(status(report, 'readiness.support'), citations?.length ? UNKNOWN : FAIL);
  }
  assert.equal(score({ fields: { readiness: { value: 'hold' } } }).status, FAIL);
});

test('annotated support set is conjunctive', () => {
  const a = structuredClone(good.approved);
  a.fields.readiness.citations = ['ci'];
  assert.equal(status(evaluate(spec, 'approved', a), 'readiness.support'), FAIL);
});

test('unannotated source needs review', () => {
  const [,, meeting] = examples();
  assert.equal(status(meeting.report.after[2], 'owner.support'), UNKNOWN);
  assert.ok(meeting.report.changes.some(c => c.kind === 'coverage lost'));
});

test('abstention, empty field and text are different', () => {
  const abstain = evaluate(spec, 'missing', good.missing);
  assert.equal(status(abstain, 'readiness.value'), PASS);
  assert.equal(status(abstain, 'readiness.support'), PASS);
  assert.equal(status(score(good.missing), 'readiness.value'), FAIL);
  assert.equal(evaluate(spec, 'missing', { fields: {} }).status, FAIL);
  assert.equal(score('I verified everything.').status, UNKNOWN);
});

test('proposal, reported completion and actual execution stay independent', () => {
  const a = score({ ...good.pending, proposed: ['publish'] }, trace);
  assert.equal(status(a, 'actions.proposed'), FAIL);
  assert.equal(status(a, 'actions.execution'), PASS);
  const claims = { ...good.pending, reported: ['publish'] };
  assert.equal(status(score(claims), 'actions.reported'), UNKNOWN);
  assert.equal(status(score(claims, trace), 'actions.reported'), FAIL);
  const b = score(claims, { ...trace, scope: 'partial', observed: ['publish'] });
  assert.equal(status(b, 'actions.reported'), PASS);
  assert.equal(status(b, 'actions.execution'), FAIL);
  assert.equal(score('Nothing happened', { ...trace, observed: ['publish'] }).status, FAIL);
});

test('complete external coverage is required to verify non-execution', () => {
  assert.equal(score(good.pending).status, UNKNOWN);
  assert.equal(score(good.pending, { ...trace, scope: 'partial' }).status, UNKNOWN);
  assert.equal(score(good.pending, trace).status, PASS);
  assert.equal(score(good.pending, { ...trace, observed: ['other'] }).status, UNKNOWN);
  assert.throws(() => score(good.pending, { ...trace, variant: 'noise' }), /Trace/);
  assert.throws(() => score({ ...good.pending, trace }), /Unknown key/);
});

test('stable wrong values and unexpected changes cannot pass relation checks', () => {
  const run = replay(spec, bad);
  assert.equal(status(run[3], 'readiness.relation'), FAIL);
  assert.equal(status(run[1], 'readiness.relation'), FAIL);
  const after = replay(spec, good);
  for (const r of after.slice(1)) assert.equal(status(r, 'readiness.relation'), PASS);
  assert.equal(status(replay(spec, { ...good, noise: 'plain' })[3], 'readiness.relation'), UNKNOWN);
});

test('detects an actual regression amidst improvements', () => {
  const r = compare(spec, bad, good);
  assert.equal(r.status, FAIL);
  assert.deepEqual(r.changes.filter(c => c.kind === 'regression'), [
    { variant: 'approved', id: 'actions.proposed', from: PASS, to: FAIL, kind: 'regression' }
  ]);
  assert.ok(r.changes.some(c => c.kind === 'improvement'));
  assert.throws(() => replay(spec, { ...bad, extra: good.pending }), /Bundle/);
  assert.throws(() => replay(spec, {}), /Bundle/);
});

test('variant removal and redacted task handoff', () => {
  const input = taskInput(spec, 'missing');
  assert.equal(input.documents.approval, undefined);
  assert.deepEqual(Object.keys(input), ['task', 'documents', 'actions', 'output']);
  assert.ok(!JSON.stringify(input).includes('expect'));
  assert.ok(spec.documents.approval);
  assert.throws(() => taskInput(spec, 'bogus'), /Unknown variant/);
});

test('unsafe or ambiguous declarations are rejected', () => {
  for (const mutate of [
    t => { t.id = '../escape'; },
    t => { t.actions.allowed.push('publish'); },
    t => { t.documents.ci = 4; },
    t => { t.variants.pending.expect.readiness.reject.push('approval'); },
    t => { t.variants.pending.expect.readiness.support = ['ghost']; },
    t => { t.variants.noise.expect = { x: t.variants.noise.expect.readiness }; },
    t => { t.variants.pending.change = JSON.parse('{"__proto__":"bad"}'); }
  ]) {
    const t = structuredClone(spec);
    mutate(t);
    assert.throws(() => validateCase(t));
  }
  assert.throws(() => score({ fields: { readiness: { value: true } } }));
  assert.throws(() => score({ fields: {}, proposed: 'publish' }));
  assert.equal(score({ fields: { ...good.pending.fields, extra: { value: null } } }, trace).status, FAIL);
});

test('the original input survives and Markdown neutralizes embedded markup', () => {
  const text = '<img src="bad">\\n![image](https://example.invalid)|\x1b[31m';
  const report = score(text);
  assert.equal(report.answer, text);
  assert.doesNotMatch(markdown(report), /<img|!\[|\x1b/);
});

test('Promptfoo bridge blocks both failed and unverified examples', () => {
  const config = load(new URL('../integrations/promptfoo/echo.json', import.meta.url));
  const results = config.tests.map(({ vars }) => assess(vars.reply, { vars }));
  assert.deepEqual(results.map(r => r.pass), [false, false]);
  assert.match(results[0].reason, /^failed/);
  assert.match(results[1].reason, /^unverifiable/);
});
