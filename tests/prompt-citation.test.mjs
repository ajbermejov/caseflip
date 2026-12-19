import test from 'node:test';
import assert from 'node:assert/strict';
import { compare, FAIL, PASS } from '../src/engine.mjs';

test('shortening a release decision must preserve its policy citation', () => {
  const policy = {
    id: 'prompt-citation',
    task: 'Should we release the build or hold it?',
    documents: { policy: 'Keep the release on hold until the review is complete.' },
    variants: {
      base: { expect: { decision: { value: 'hold', support: ['policy'], reject: [] } } }
    }
  };
  const answer = (raw, citations) => ({
    base: { raw, fields: { decision: { value: 'hold', citations } } }
  });
  const original = answer('Keep the release on hold until review [policy].', ['policy']);
  const result = compare(policy, original, answer('Hold.', []));

  for (const report of [result.before[0], result.after[0]]) {
    assert.equal(report.checks.find(c => c.id === 'decision.value').status, PASS);
  }
  assert.equal(result.status, FAIL);
  assert.deepEqual(result.changes.find(c => c.id === 'decision.citation'), {
    variant: 'base', id: 'decision.citation', from: PASS, to: FAIL, kind: 'regression'
  });

  const restored = compare(policy, original, answer('Hold [policy].', ['policy']));
  assert.equal(restored.status, PASS);
  assert.deepEqual(restored.changes, []);
});
