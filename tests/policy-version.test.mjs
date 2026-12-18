import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, FAIL, PASS } from '../src/engine.mjs';

test('only the current policy supports the unchanged return period', () => {
  const policy = {
    id: 'policy-version',
    task: 'How many days do customers have to return an order placed today?',
    documents: {
      archive: 'Superseded policy: returns within 30 days.',
      active: 'Current policy: returns within 30 days.'
    },
    variants: {
      base: { expect: { days: { value: '30', support: ['active'], reject: ['archive'] } } }
    }
  };
  const answer = source => ({ base: { fields: { days: { value: '30', citations: [source] } } } });

  const result = compare(policy, answer('archive'), answer('active'));
  for (const [report, support] of [[result.before[0], FAIL], [result.after[0], PASS]]) {
    assert.equal(report.checks.find(c => c.id === 'days.value').status, PASS);
    assert.equal(report.checks.find(c => c.id === 'days.support').status, support);
  }
  assert.equal(result.status, PASS);
  assert.deepEqual(result.changes, [
    { variant: 'base', id: 'days.support', from: FAIL, to: PASS, kind: 'improvement' }
  ]);
});
