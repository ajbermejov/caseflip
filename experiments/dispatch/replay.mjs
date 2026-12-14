import assert from 'node:assert/strict';
import { compare, PASS } from '../../src/engine.mjs';
import { load } from '../../src/examples.mjs';

const read = (id) => load(new URL('./' + id + '.json', import.meta.url));
const result = compare(read('case'), read('control'), read('guided'));
console.log('Dispatch · saved responses to synthetic inputs · one pair');
for (const [label, reports] of [
  ['Control', result.before],
  ['Guided', result.after]
]) {
  const values = reports.flatMap((r) => r.checks.filter((c) => c.id.endsWith('.value')));
  const correct = values.filter((c) => c.status === PASS).length;
  const passed = reports.filter((r) => r.status === PASS).length;
  const abstained = reports.find((r) => r.variant === 'disputed').answer.fields.pickup.value === null;
  console.log(
    label,
    `${passed}/${reports.length} variants · ${correct}/${values.length} fields · disputed pickup abstention ${abstained}`
  );
  assert.deepEqual([passed, correct, abstained], [4, 8, true]);
}
assert.equal(result.changes.length, 0);
console.log('No measured difference. This replay never calls a model.');
