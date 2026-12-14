import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compare, PASS } from '../src/engine.mjs';
import { load } from '../src/examples.mjs';

test('the first three JSON blocks in the guide are a complete fourth case', () => {
  const guide = readFileSync(new URL('../docs/cases.md', import.meta.url), 'utf8');
  const blocks = [...guide.matchAll(/```json\n([\s\S]*?)\n```/g)].map(m => JSON.parse(m[1]));
  const files = ['case', 'before', 'after'].map(name =>
    load(new URL('../examples/timezone/' + name + '.json', import.meta.url)));
  assert.deepEqual(blocks.slice(0, 3), files);
  const r = compare(...files);
  assert.equal(r.status, PASS);
  assert.deepEqual(r.changes.map(c => c.kind), ['improvement', 'improvement']);
});
