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

test('both guides explain field 36 with matching references and citations', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const esGuide = readFileSync(new URL('../docs/es.md', import.meta.url), 'utf8');

  assert.match(readme, /field 36/i);
  assert.match(readme, /ssri/);
  assert.match(readme, /installed version/i);
  assert.match(readme, /round 1/i);
  assert.match(readme, /Sources cited/);
  assert.match(readme, /Required sources/);
  assert.match(readme, /Table only/);
  assert.match(readme, /With instructions/);
  assert.match(readme, /7\.1\.2/);

  assert.match(esGuide, /campo 36/i);
  assert.match(esGuide, /ssri/);
  assert.match(esGuide, /versión instalada/i);
  assert.match(esGuide, /ronda 1/i);
  assert.match(esGuide, /Fuentes citadas/);
  assert.match(esGuide, /Fuentes exigidas/);
  assert.match(esGuide, /Solo tabla/);
  assert.match(esGuide, /Con instrucciones/);
  assert.match(esGuide, /7\.1\.2/);
});
