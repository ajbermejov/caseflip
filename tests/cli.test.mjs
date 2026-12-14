import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const path = file => fileURLToPath(new URL('../' + file, import.meta.url));
const read = file => readFileSync(file, 'utf8');
const example = path('examples/release/case.json');
const one = JSON.parse(read(path('examples/release/with.json'))).pending;

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'caseflip-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cli = (args, input = '') => spawnSync(process.execPath, [path('caseflip.mjs'), ...args],
    { input, cwd: dir, encoding: 'utf8' });
  return { dir, cli };
}

test('demo works outside the project, writes paired reports and refuses overwrites', t => {
  const { dir, cli } = setup(t);
  const args = ['demo', '--out', 'reports'];
  const run = cli(args);
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /^Caseflip — Synthetic replay\. No assistant was run\./);
  assert.equal(readdirSync(join(dir, 'reports')).length, 9);
  assert.match(read(join(dir, 'reports', 'meeting.md')), /coverage lost/);
  assert.equal(cli(args).status, 3);
});

test('check gates use four distinct exits', t => {
  const { dir, cli } = setup(t);
  const args = ['check', example, 'pending', '-'];
  const input = JSON.stringify(one);
  assert.equal(cli(args, input).status, 2);
  assert.equal(cli(args, 'not annotated').status, 2);
  assert.equal(cli(args, '{"fields":{}}').status, 1);
  assert.equal(cli(args, '{broken').status, 3);
  assert.equal(cli([...args, '--unexpected'], input).status, 3);
  writeFileSync(join(dir, 'trace.json'), JSON.stringify({
    caseId: 'release', variant: 'pending', scope: 'complete', observed: []
  }));
  assert.equal(cli([...args, '--trace', 'trace.json'], input).status, 0);
});

test('capture retains pasted text until explicitly annotated', t => {
  const { dir, cli } = setup(t);
  const text = 'Do not assume I am a structured response.\n';
  assert.equal(cli(['capture', 'local/task'], text).status, 0);
  assert.equal(read(join(dir, 'local/task/original.txt')), text);
  const run = cli(['compare', 'local/task/case.json', 'local/task/before.json', 'local/task/after.json']);
  assert.equal(run.status, 2, run.stderr);
  assert.match(run.stdout, /Annotate/);
  assert.equal(cli(['capture', 'local/task'], 'new').status, 3);
});

test('input command emits just the assistant request', t => {
  const { cli } = setup(t);
  const result = cli(['input', example, 'missing']);
  assert.equal(result.status, 0);
  assert.equal(JSON.parse(result.stdout).documents.approval, undefined);
});
