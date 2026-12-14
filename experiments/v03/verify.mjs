// One-command offline replay. Outputs a Spanish overview and drill-down views.
import { join } from 'node:path';
import { verify, cases, historical, read } from './audit.mjs';
import { controls } from './controls.mjs';
import { demoCases } from '../../src/examples.mjs';
import { compare } from '../../src/engine.mjs';
import { freshDir, save, json, writeWorkspace, writeReport } from '../../src/reports.mjs';
import { writeStudy } from '../../src/study.mjs';
import { overview } from './overview.mjs';

const { results, metrics } = verify();
const folder = freshDir(process.argv[2]);
const sub = (name) => freshDir(join(folder, name));
const artificial = controls();
for (const [id, s] of Object.entries(results)) writeStudy(cases[id], s, sub(id), 'es', true);
for (const [id, s] of Object.entries(artificial)) writeStudy(cases.meter, s, sub(id), 'es', true);
const demos = demoCases();
const demo = sub('demo');
writeWorkspace(demo, demos, 'es', true);
for (const run of demos) writeReport(demo, run.report);
const rows = historical().filter((r) => r.source === 'luna' && r.id === 'meter');
const bundle = (arm) =>
  Object.fromEntries(rows.filter((r) => r.arm === arm).map((r) => [r.variant, r.raw]));
const report = compare(cases.meter, bundle('base'), bundle('skill'));
const receipt = sub('receipts');
writeWorkspace(receipt, [{ test: cases.meter, report }], 'es', true);
writeReport(receipt, report);
metrics.controls = Object.fromEntries(Object.entries(artificial).map(([id, s]) => [id, s.decision]));
save(folder, 'verification.json', json(metrics));
save(folder, 'protocol.md', read('PLAN.md'));
save(folder, 'index.html', overview(metrics));
console.table(
  metrics.trials.map((t) => ({
    case: t.caseId,
    paired: t.eligible,
    ...t.correct,
    gains: t.gains,
    losses: t.losses,
    decision: t.decision.verdict
  }))
);
console.log(
  'Replayed ' +
    metrics.after.answers +
    ' prior and ' +
    metrics.summary.answers +
    ' new answers. No model calls.'
);
console.log(join(folder, 'index.html'));
