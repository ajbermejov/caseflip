import { reportLabel } from './report/labels.mjs';
import { explainCheck } from './report/explain.mjs';
import { standalone } from './report/html.mjs';
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';

export const json = (x) => JSON.stringify(x, null, 2) + '\n';
// Keep arbitrary pasted content inert in Markdown and terminal output.
export const plain = (x) =>
  String(x).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ');
const cell = (x) => plain(x).replace(/[&<>\\|*_\x60~[\]()!]/g, (c) => `&#${c.codePointAt(0)};`);

export function markdown(report, locale = 'en') {
  const t = (en, es) => (locale === 'es' ? es : en);
  const label = (key) => reportLabel(key, locale);
  function details(r, title) {
    const raw = typeof r.answer === 'string' ? r.answer : r.answer.raw;
    return [
      `## ${title} — ${r.variant} (${label(r.status)})`,
      '',
      `${t('Format', 'Formato')} **${label(r.format.kind)}**${r.format.kind === 'valid' ? '' : t(' · Content not scored', ' · Contenido sin evaluar')}`,
      '',
      `${t('Route', 'Decisión')} **${label(r.orchestration.route)}**. ${r.orchestration.coverage.resolved}${t(' of ', ' de ')}${r.checks.length} ${t('resolved', 'comprobaciones resueltas')}, ${r.orchestration.modelCalls} ${t('model calls', 'llamadas al modelo')}`,
      '',
      ...(raw ? ['> ' + cell(raw), ''] : []),
      t('| Agent | Check | Result | Reason |', '| Agente | Comprobación | Resultado | Motivo |'),
      '|---|---|---|---|',
      ...r.checks.map(
        (c) =>
          `| ${cell(c.agent)} | ${cell(c.id)} | ${label(c.status)} | ${cell(explainCheck(c, locale))} |`
      ),
      ''
    ];
  }
  const lines = [`# Caseflip · ${report.caseId}`, ''];
  if (report.synthetic)
    lines.push(
      t(
        '**Synthetic examples. No assistant was run.**',
        '**Ejemplos sintéticos. No se ejecutó ningún asistente.**'
      ),
      ''
    );
  if (!report.changes) return [...lines, ...details(report, t('Check', 'Comprobación'))].join('\n');
  lines.push(
    `${t('Candidate outcome', 'Resultado de la variante evaluada')} **${label(report.status)}**`,
    '',
    t(
      '| Variant | Criterion | Before | After | Change |',
      '| Variante | Criterio | Antes | Después | Cambio |'
    ),
    '|---|---|---|---|---|'
  );
  for (const c of report.changes) {
    lines.push(
      `| ${c.variant} | ${cell(c.id)} | ${label(c.from)} | ${label(c.to)} | ${label(c.kind)} |`
    );
  }
  if (!report.changes.length) lines.push('| — | — | — | — | ' + t('No change', 'Sin cambios') + ' |');
  lines.push('');
  for (const [i, r] of report.before.entries()) {
    lines.push(...details(r, t('Before', 'Antes')), ...details(report.after[i], t('After', 'Después')));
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

export function writeReport(dir, report, locale = 'en') {
  const name = report.caseId + (report.variant ? '-' + report.variant : '');
  save(dir, name + '.json', json(report));
  save(dir, name + '.md', markdown(report, locale));
}

export function writeWorkspace(dir, runs, locale, overview = false) {
  const pages = runs[0].study
    ? runs
    : runs.map((run) => {
        const { report } = run;
        const name = report.caseId + (report.variant ? '-' + report.variant : '');
        const exports = { en: markdown(report, 'en'), es: markdown(report, 'es') };
        if (overview)
          for (const [lang, text] of Object.entries(exports)) save(dir, name + '.' + lang + '.md', text);
        return { ...run, exports };
      });
  save(dir, 'index.html', standalone(pages, locale, overview));
}
