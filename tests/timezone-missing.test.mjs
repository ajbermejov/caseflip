import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, PASS, FAIL } from '../src/engine.mjs';
import { load } from '../src/examples.mjs';
import { documentsFor } from '../src/schema.mjs';

const read = name => load(new URL('../examples/timezone/' + name + '.json', import.meta.url));
const spec = read('case');
const utc = read('after').base;
const local = read('before').base;
spec.variants.missing = {
  change: { export: null },
  expect: { timezone: { value: null, support: [], reject: ['screen'] } }
};

const score = answer => evaluate(spec, 'missing', answer);
const status = (report, id) => report.checks.find(c => c.id === id).status;

test('the CSV specification supports UTC until it is removed', () => {
  assert.equal(evaluate(spec, 'base', utc).status, PASS);
  assert.deepEqual(documentsFor(spec, 'missing'), { screen: spec.documents.screen });

  const stale = score(utc);
  assert.equal(stale.status, FAIL);
  assert.equal(status(stale, 'timezone.citation'), FAIL);
});

test('the dashboard is still present but cannot establish the CSV time zone', () => {
  const report = score(local);
  assert.equal(report.status, FAIL);
  assert.equal(status(report, 'timezone.citation'), PASS);
  assert.equal(status(report, 'timezone.support'), FAIL);
});

test('without the CSV specification, abstention is explicit, not an omitted field', () => {
  const abstain = score({ fields: { timezone: { value: null, citations: [] } } });
  assert.equal(abstain.status, PASS);

  const omitted = score({ fields: {} });
  assert.equal(omitted.status, FAIL);
  assert.equal(status(omitted, 'timezone.value'), FAIL);
});
