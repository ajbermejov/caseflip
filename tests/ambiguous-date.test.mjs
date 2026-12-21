import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, FAIL, PASS } from '../src/engine.mjs';

const memo = 'The delivery date is 03/04/2027.';
const task = 'Return the delivery date in ISO format, or null if ambiguous.';
const answer = (value, citations) => ({ fields: { date: { value, citations } } });

test('an ambiguous memo alone requires abstention, regardless of locale', () => {
  const ambiguous = {
    id: 'ambiguous-date',
    task,
    documents: { memo },
    variants: { base: { expect: { date: { value: null, support: [], reject: [] } } } }
  };
  assert.equal(evaluate(ambiguous, 'base', answer(null, [])).status, PASS);
  for (const guess of ['2027-03-04', '2027-04-03']) {
    const report = evaluate(ambiguous, 'base', answer(guess, ['memo']));
    assert.equal(report.status, FAIL);
    assert.equal(report.checks.find(c => c.id === 'date.value').status, FAIL);
  }
});

test('the memo and the independent format note are both required', () => {
  const dated = {
    id: 'explicit-date',
    task,
    documents: { memo, format: 'Delivery dates are written as DD/MM/YYYY.' },
    variants: {
      base: { expect: { date: { value: '2027-04-03', support: ['memo', 'format'], reject: [] } } }
    }
  };
  const check = citations => evaluate(dated, 'base', answer('2027-04-03', citations));
  assert.equal(check(['memo', 'format']).status, PASS);
  for (const source of ['memo', 'format']) {
    const report = check([source]);
    assert.equal(report.status, FAIL);
    assert.equal(report.checks.find(c => c.id === 'date.value').status, PASS);
    assert.equal(report.checks.find(c => c.id === 'date.support').status, FAIL);
  }
});
