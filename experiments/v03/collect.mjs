import { readFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { prepare, execute, skillBody, readStudy } from '../../src/repeat.mjs';
import { json, save } from '../../src/reports.mjs';
import assert from 'node:assert/strict';

const text = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const read = (p) => JSON.parse(text(p));
const dest = resolve(process.argv[2]),
  runner = process.argv[3];
const schedules = read('../stress/schedule.json');
const skill = skillBody(text('../../skills/evidence-check/SKILL.md'));
mkdirSync(dest);
for (const id of ['quota', 'release', 'handoff', 'meter']) {
  const test = read(
    id === 'meter' ? '../../examples/receipts/case.json' : '../stress/cases/' + id + '.json'
  );
  const input = (v, arm) =>
    text('../stress/inputs/' + schedules.find((r) => r.variant === v && r.arm === arm).packet + '.txt');
  for (const v of Object.keys(test.variants)) {
    assert.equal(input(v, 'base'), input(v, 'repeat'));
    assert.equal(input(v, 'base') + '\n' + skill + '\n', input(v, 'skill'));
  }
  const task = prepare(test, skill, 5, join(dest, id), (v) => input(v, 'base'));
  execute(task, runner, (_, i, n) => {
    if (i % 9 === 0) console.log(id, i, n);
  });
  save(task.folder, 'study.json', json(readStudy(test, task.folder)));
}
