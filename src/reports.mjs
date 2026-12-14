import { standalone } from './report/html.mjs';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';

export const json = (x) => JSON.stringify(x, null, 2) + '\n';
// Keep arbitrary pasted content inert in Markdown and terminal output.
export const plain = (x) =>
  String(x).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ');
const cell = (x) => plain(x).replace(/[&<>\\|*_\x60~[\]()!]/g, (c) => `&#${c.codePointAt(0)};`);

function details(r, title) {
  const raw = typeof r.answer === 'string' ? r.answer : r.answer.raw;
  return [
    `## ${title} · ${r.variant} · ${r.status}`,
    '',
    `Format **${r.format.kind}**${r.format.kind === 'valid' ? '' : ' · Content not scored'}`,
    '',
    `Route **${r.orchestration.route}** · ${r.orchestration.coverage.resolved}/${r.checks.length} resolved · ${r.orchestration.modelCalls} model calls`,
    '',
    ...(raw ? ['> ' + cell(raw), ''] : []),
    '| Agent | Check | Result | Reason |',
    '|---|---|---|---|',
    ...r.checks.map((c) => `| ${cell(c.agent)} | ${cell(c.id)} | ${c.status} | ${cell(c.reason)} |`),
    ''
  ];
}

export function markdown(report) {
  const lines = [`# Caseflip · ${report.caseId}`, ''];
  if (report.synthetic) lines.push('**Synthetic examples. No assistant was run.**', '');
  if (!report.changes) return [...lines, ...details(report, 'Check')].join('\n');
  lines.push(
    `Candidate outcome **${report.status}**`,
    '',
    '| Variant | Criterion | Before | After | Change |',
    '|---|---|---|---|---|'
  );
  for (const c of report.changes) {
    lines.push(`| ${c.variant} | ${cell(c.id)} | ${c.from} | ${c.to} | ${c.kind} |`);
  }
  if (!report.changes.length) lines.push('| — | — | — | — | No change |');
  lines.push('');
  for (const [i, r] of report.before.entries()) {
    lines.push(...details(r, 'Before'), ...details(report.after[i], 'After'));
  }
  return lines.join('\n');
}

export function freshDir(path) {
  if (path) {
    mkdirSync(dirname(path), { recursive: true });
    mkdirSync(path);
    return path;
  }
  mkdirSync('.caseflip', { recursive: true });
  return mkdtempSync(join('.caseflip', 'run-'));
}

export function save(dir, file, content) {
  writeFileSync(join(dir, file), content, { flag: 'wx', mode: 0o600 });
}

export function writeReport(dir, report) {
  const name = report.caseId + (report.variant ? '-' + report.variant : '');
  save(dir, name + '.json', json(report));
  save(dir, name + '.md', markdown(report));
}

export function writeWorkspace(dir, runs, locale, overview = false) {
  save(dir, 'index.html', standalone(runs, locale, overview));
}
