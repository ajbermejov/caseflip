// Re-evaluate the saved answer, without contacting any model or service.
import { readFileSync, existsSync } from 'node:fs';
import { compare, evaluate } from './src/engine.mjs';
import { validateBundle } from './src/agents/sentinel.mjs';

const file = name => new URL(name + '.json', import.meta.url);
const read = name => JSON.parse(readFileSync(file(name), 'utf8'));
try {
  const test = read('case');
  const after = read('after');
  const before = existsSync(file('before')) ? read('before') : null;
  const paired = before ? compare(test, before, after) : null;
  if (!paired) {
    validateBundle(test, after, {});
    if (Object.keys(test.variants).length !== 1) throw Error('Expected one base variant');
  }
  const reports = paired?.after ?? [evaluate(test, 'base', after.base)];
  const status = paired?.status ?? reports[0].status;
  // Only print the status and IDs. Keep document text and answers out of CI logs.
  console.log('Caseflip ·', status);
  for (const report of reports) {
    for (const check of report.checks) console.log(report.variant, check.id, check.status);
  }
  for (const change of paired?.changes ?? []) console.log(change.kind, change.id);
  process.exitCode = {verified:0, failed:1, unverifiable:2}[status];
} catch {
  console.error('Invalid input / Entrada no válida. Check case.json, after.json and optional before.json.');
  process.exitCode = 3;
}
