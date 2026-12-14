import { spawnSync } from 'node:child_process';
import { isAbsolute } from 'node:path';
import { writeFileSync, appendFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { jobs, protocol, read } from './pilot.mjs';

const [runner, file] = process.argv.slice(2);
assert.ok(runner && isAbsolute(runner) && file, 'Pass an absolute local executable and a new recording path');
assert.deepEqual(protocol, JSON.parse(read('protocol.json')));
writeFileSync(file, '', { flag: 'wx' });
for (const [i, job] of jobs.entries()) {
  const started = Date.now();
  const res = spawnSync(runner, [], { input: JSON.stringify(job.request), encoding: 'utf8', timeout: 90000 });
  const result = res.status === 0 ? JSON.parse(res.stdout) :
    { error: res.error?.code || 'Process exit ' + res.status, deliveries: [] };
  const entry = { id: job.id, requestHash: job.requestHash, ms: Date.now() - started, ...result };
  appendFileSync(file, JSON.stringify(entry) + '\n');
  if ((i + 1) % 6 === 0) console.log(i + 1, '/', jobs.length);
}
