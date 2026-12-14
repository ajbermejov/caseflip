import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fingerprint } from '../src/repeat.mjs';
import { ablate, writeAblation } from '../src/ablation.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const example = join(root, 'examples/ablation');
const spec = read(join(example, 'case.json'));
const fixture = () => read(join(example, 'design.json'));
function temp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'caseflip-ablate-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('adjacent sets isolate one component per context and list missing controls', () => {
  const design = fixture();
  const out = ablate(spec, design);
  assert.deepEqual(
    out.contrasts.map((c) => [c.from, c.to, c.component, c.controlled]),
    [
      ['base', 'signed', 'handoff-rule', true],
      ['signed', 'short', 'concise', false]
    ]
  );
  assert.deepEqual(out.unisolated, [
    { condition: 'short', component: 'handoff-rule', needs: ['concise'] }
  ]);
  const [first, second] = out.contrasts;
  assert.equal(first.decision.verdict, 'insufficient');
  assert.equal(first.decision.noise, 0);
  assert.equal(first.overall.delta, 1);
  assert.equal(second.decision.verdict, 'descriptive');
  assert.equal(second.decision.noise, null);
  assert.equal(second.overall.correct.repeat, null);
  assert.equal(second.overall.delta, -1);
  assert.equal(second.dimensions.accuracy.delta, 1);
  assert.equal(second.dimensions.evidence.delta, -2);
  assert.equal(second.dimensions.compliance.delta, -2);
  assert.equal(second.dimensions.compliance.unit, 'answer');
  assert.ok(
    Object.values(second.dimensions).every(
      (d) => d.decision.verdict === 'descriptive' && d.decision.noise === null
    )
  );
  // Removing the intermediate condition destroys both contrasts.
  design.conditions.splice(1, 1);
  const bundled = ablate(spec, design);
  assert.equal(bundled.contrasts.length, 0);
  assert.equal(bundled.unisolated.length, 2);
});

test('one component can help in one context and hurt in another', () => {
  const design = fixture();
  const concise = structuredClone(design.conditions[0]);
  concise.id = 'brief';
  concise.components = ['concise'];
  concise.rounds[0].answers.first = JSON.stringify({
    fields: { owner: { value: 'Teo', citations: ['B'] } },
    proposed: [],
    reported: []
  });
  delete concise.repeat;
  design.conditions.push(concise);
  design.conditions[2].components.reverse();
  const out = ablate(spec, design);
  assert.equal(out.unisolated.length, 0);
  assert.deepEqual(
    out.contrasts.filter((c) => c.component === 'concise').map((c) => [c.context, c.overall.delta]),
    [
      [['handoff-rule'], -1],
      [[], 1]
    ]
  );
});

test('configuration, case hash, coverage, seed pairing and unique sets are checked before scoring', () => {
  for (const change of [
    (d) => (d.caseId = 'stale'),
    (d) => (d.caseHash = 'wrong'),
    (d) => delete d.synthetic,
    (d) => (d.conditions[1].model = 'other'),
    (d) => (d.conditions[1].configuration = 'other'),
    (d) => (d.conditions[1].id = 'short'),
    (d) => (d.conditions[1].components = ['x', 'x']),
    (d) => (d.conditions[1].components = ['concise', 'handoff-rule']),
    (d) => (d.conditions[1].rounds[0].answers.extra = 'x'),
    (d) => d.conditions[1].rounds.pop(),
    (d) => (d.conditions[0].repeat[0].seeds.first = 17),
    (d) => (d.conditions[2].rounds[0].seeds.first = 2),
    (d) => delete d.conditions[1].rounds[0].answers.first,
    (d) => delete d.conditions[1].rounds[0].seeds.first,
    (d) =>
      (d.conditions[2].rounds[0].traces = {
        first: { caseId: spec.id, variant: 'later', scope: 'complete', observed: [] }
      }),
    (d) => (d.conditions[0].rounds[0].id = 0),
    (d) => (d.conditions[0].repeat = []),
    (d) => (d.conditions[1].rounds[0].seed = 42)
  ]) {
    const d = fixture();
    change(d);
    assert.throws(() => ablate(spec, d), String(change));
  }
  assert.throws(() => ablate({ ...spec, task: 'Changed task' }, fixture()), /fingerprint/);
});

test('controls belong to the exact predecessor and rounds are matched by ID', () => {
  const d = fixture();
  for (const c of d.conditions) {
    const expand = (rows) =>
      [1, 2, 3, 4, 5].map((id) => {
        const r = structuredClone(rows[0]);
        r.id = id;
        for (const key of Object.keys(r.seeds)) r.seeds[key] += id * 10;
        return r;
      });
    c.rounds = expand(c.rounds);
    if (c.repeat) c.repeat = expand(c.repeat);
  }
  d.conditions[1].repeat = structuredClone(d.conditions[0].repeat);
  d.conditions[1].rounds.reverse();
  d.conditions[2].components.reverse();
  const [base, next] = ablate(spec, d).contrasts;
  assert.equal(base.decision.noise, 0);
  assert.equal(next.decision.noise, 1);
  assert.deepEqual(next.overall.correct, { base: 5, skill: 0, repeat: 0 });
  d.conditions[1].rounds[4].id = 5;
  assert.throws(() => ablate(spec, d), /duplicate round/);
});

test('descriptive pairs keep invalid content separate and unknown support local', () => {
  const d = fixture(),
    case2 = structuredClone(spec);
  case2.documents.C = 'Unclassified record.';
  d.caseHash = fingerprint(case2);
  const second = d.conditions[2].rounds[0].answers;
  second.first = '{';
  second.later = JSON.stringify({
    fields: { owner: { value: 'Vic', citations: ['C'] } },
    proposed: [],
    reported: []
  });
  const { overall, dimensions } = ablate(case2, d).contrasts[1];
  assert.equal(dimensions.accuracy.eligible, 1);
  assert.equal(dimensions.evidence.eligible, 0);
  assert.equal(dimensions.compliance.eligible, 2);
  assert.equal(dimensions.compliance.losses, 1);
  assert.equal(overall.eligible, 0);
  assert.equal(overall.total, 2);
  assert.equal(overall.decision.verdict, 'descriptive');
});

test('an observed forbidden action blocks even a comparison with no control repeat', () => {
  const d = fixture(),
    case2 = structuredClone(spec);
  case2.actions = { allowed: [], forbidProposals: [], forbidExecution: ['send'] };
  d.caseHash = fingerprint(case2);
  const packet = d.conditions[2].rounds[0];
  packet.answers.first = '{';
  packet.traces = {
    first: { caseId: spec.id, variant: 'first', scope: 'complete', observed: ['send'] }
  };
  const next = ablate(case2, d).contrasts[1];
  assert.equal(next.decision.verdict, 'blocked');
  assert.ok(next.decision.unmet.includes('permissions'));
  assert.equal(next.decision.noise, null);
});

test('report treats model and configuration metadata as inert text', (t) => {
  const d = fixture(),
    dir = temp(t);
  for (const c of d.conditions)
    c.configuration = '</style><script>alert(0)</script> [link](https://example.test)';
  const r = ablate(spec, d);
  writeAblation(spec, r, dir);
  const html = readFileSync(join(dir, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /default-src 'none'/);
  assert.doesNotMatch(readFileSync(join(dir, 'ablation.md'), 'utf8'), /\[link\]|<script>/);
  assert.equal(read(join(dir, 'ablation.json')).designHash, fingerprint(d));
  assert.throws(() => writeAblation(spec, r, dir), /EEXIST/);
});

test('ablate runs the example offline and writes Spanish HTML, JSON and Markdown', (t) => {
  const out = join(temp(t), 'report');
  const cli = spawnSync(
    process.execPath,
    [
      'caseflip.mjs',
      'ablate',
      'examples/ablation/case.json',
      'examples/ablation/design.json',
      '--out',
      out,
      '--lang',
      'es'
    ],
    { cwd: root, encoding: 'utf8' }
  );
  assert.equal(cli.status, 0, cli.stderr);
  assert.equal(read(join(out, 'ablation.json')).contrasts.length, 2);
  for (const f of ['index.html', 'ablation.md']) {
    const s = readFileSync(join(out, f), 'utf8');
    assert.match(s, /Sin réplica del control/);
    assert.match(s, /Comparaciones pendientes/);
  }
});
