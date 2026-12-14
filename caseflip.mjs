#!/usr/bin/env node
import { explainCheck } from './src/report/explain.mjs';
import { reportLabel } from './src/report/labels.mjs';
import { prepareChallenge } from './src/challenge.mjs';
import { parseArgs } from 'node:util';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { decode } from './src/format.mjs';
import { prepare, execute, readStudy } from './src/repeat.mjs';
import { study, writeStudy } from './src/study.mjs';
import { ablate, writeAblation } from './src/ablation.mjs';
import { evaluate, compare, PASS, FAIL } from './src/engine.mjs';
import { taskInput, validateCase, check } from './src/schema.mjs';
import { demoCases, load } from './src/examples.mjs';
import { json, markdown, plain, freshDir, save, writeReport, writeWorkspace } from './src/reports.mjs';

const help = `Caseflip · replay evidence checks locally
  node caseflip.mjs lab [--out NEW_DIR] [--lang en|es]
  node caseflip.mjs ablate CASE DESIGN.json [--out NEW_DIR] [--lang en|es]
  node caseflip.mjs demo [--out NEW_DIR] [--lang en|es]
  node caseflip.mjs repeat CASE SKILL [--rounds 5] [--runner ABSOLUTE_EXECUTABLE] [--out NEW_DIR] [--lang en|es]
  node caseflip.mjs study CASE STUDY_JSON_OR_DIR [--out NEW_DIR] [--lang en|es]
  node caseflip.mjs challenge CASE [--out NEW_DIR]
  node caseflip.mjs capture NEW_DIR < answer.txt
  node caseflip.mjs input CASE VARIANT
  node caseflip.mjs check CASE VARIANT ANSWER [--trace FILE] [--text] [--out NEW_DIR] [--lang en|es]
  node caseflip.mjs compare CASE BEFORE AFTER [--before-traces FILE] [--after-traces FILE] [--out NEW_DIR] [--lang en|es]
Use - for a pasted answer. Compare takes two JSON bundles keyed by variant.
Check/compare exit 0 verified, 1 failed, 2 unverifiable, 3 invalid input or I/O.`;

const translate = (locale) => (en, es) => (locale === 'es' ? es : en);

function demo(out, locale) {
  const t = translate(locale);
  const dir = freshDir(out);
  const runs = demoCases();
  console.log(
    t(
      'Caseflip — Synthetic replay. No assistant was run.\n',
      'Caseflip — Ejemplos sintéticos. No se ejecutó ningún asistente.\n'
    )
  );
  const r = runs[0].report.before[0];
  console.log('  ' + r.answer.raw);
  for (const check of r.checks.filter((c) => !['actions.proposed', 'actions.reported'].includes(c.id))) {
    console.log(`  ${reportLabel(check.status, locale).padEnd(13)} ${explainCheck(check, locale)}`);
  }
  console.log(
    t(
      '\n  Checks by case  Improved    Regressed    Coverage gained / lost',
      '\n  Caso            Mejoras     Retrocesos   Cobertura ganada / perdida'
    )
  );
  for (const { report } of runs) {
    const count = (kind) => String(report.changes.filter((x) => x.kind === kind).length);
    console.log(
      `  ${report.caseId.padEnd(16)}${count('improvement').padEnd(12)}${count('regression').padEnd(13)}${count('coverage gained')} / ${count('coverage lost')}`
    );
    writeReport(dir, report, locale);
  }
  writeWorkspace(dir, runs, locale);
  for (const change of runs[0].report.changes.filter((x) => x.kind === 'regression')) {
    console.log(
      `\n  ${t('Regression', 'Retroceso')} · ${change.variant} / ${change.id} · ${reportLabel(change.from, locale)} → ${reportLabel(change.to, locale)}`
    );
  }
  console.log(`\n  ${t('Interactive report', 'Informe interactivo')}  →  ${plain(dir)}/index.html`);
}

function capture(dir) {
  const raw = readFileSync(0, 'utf8');
  check(raw.trim(), 'Paste the original answer via stdin');
  freshDir(dir);
  const put = (file, data) => save(dir, file, json(data));
  put('case.json', {
    id: 'my-case',
    task: 'Replace with the original task',
    documents: { record: 'Replace with the supporting fragment' },
    variants: {
      base: { expect: { decision: { value: 'EXPECTED', support: ['record'], reject: [] } } }
    }
  });
  save(dir, 'original.txt', raw);
  put('before.json', { base: raw });
  put('after.json', { base: raw });
  save(
    dir,
    'annotation.example.json',
    json({
      fields: { decision: { value: 'ACTUAL', citations: ['record'] } },
      raw
    })
  );
  console.log(
    'Captured. Edit case.json and annotate each bundle using annotation.example.json. See docs/cases.md.'
  );
}

async function main() {
  const {
    positionals: [cmd, ...args],
    values: opts
  } = parseArgs({
    options: {
      lang: { type: 'string' },
      rounds: { type: 'string' },
      runner: { type: 'string' },
      out: { type: 'string' },
      trace: { type: 'string' },
      text: { type: 'boolean' },
      'before-traces': { type: 'string' },
      'after-traces': { type: 'string' },
      version: { type: 'boolean', short: 'v' },
      help: { type: 'boolean' }
    },
    allowPositionals: true
  });
  if (opts.version)
    return console.log('Caseflip ' + load(new URL('./package.json', import.meta.url)).version);
  if (opts.help || !cmd) return console.log(help);
  const usage = {
    lab: [0, 'out', 'lang'],
    ablate: [2, 'lang', 'out'],
    demo: [0, 'out', 'lang'],
    repeat: [2, 'rounds', 'runner', 'out', 'lang'],
    study: [2, 'out', 'lang'],
    challenge: [1, 'out'],
    capture: [1],
    input: [2],
    check: [3, 'lang', 'out', 'trace', 'text'],
    compare: [3, 'lang', 'out', 'before-traces', 'after-traces']
  };
  check(
    Object.hasOwn(usage, cmd) &&
      args.length === usage[cmd][0] &&
      Object.keys(opts).every((k) => usage[cmd].includes(k) && opts[k]),
    'Invalid arguments. Try --help'
  );
  const locale = opts.lang ?? 'en';
  check(['en', 'es'].includes(locale), 'Use --lang en or --lang es');
  const t = translate(locale);
  const label = (key) => reportLabel(key, locale);
  if (cmd === 'demo') return demo(opts.out, locale);
  if (cmd === 'lab') {
    const { renderLab } = await import('./experiments/field/lab.mjs');
    return renderLab(opts.out, undefined, locale);
  }
  if (cmd === 'capture') return capture(args[0]);
  const [file, a, b] = args;
  const test = load(file);
  if (cmd === 'ablate') {
    const result = ablate(test, load(a));
    const dir = freshDir(opts.out);
    writeAblation(test, result, dir, locale);
    console.log(
      `${result.contrasts.length} ${t('component comparisons', 'comparaciones de componentes')} · ${result.unisolated.length} ${t('missing controls', 'controles pendientes')}`
    );
    console.log(t('Report → ', 'Informe → ') + plain(dir) + '/index.html');
    return;
  }
  if (cmd === 'repeat' || cmd === 'study') {
    let data,
      target = opts.out;
    if (cmd === 'repeat') {
      const task = prepare(test, readFileSync(a, 'utf8'), Number(opts.rounds ?? 5), target);
      console.log(
        t('Packets → ', 'Paquetes → ') + plain(task.folder) + '/inputs · ' + task.plan.jobs.length
      );
      if (!opts.runner) {
        console.log(
          t(
            'Save each matching response in answers/ then run study on this folder.',
            'Guarda cada respuesta en answers/ y ejecuta study sobre esta carpeta.'
          )
        );
        return;
      }
      execute(task, opts.runner);
      data = readStudy(test, task.folder);
      target = join(task.folder, 'report');
    } else data = statSync(a).isDirectory() ? readStudy(test, a) : load(a);
    const summary = study(test, data);
    const root = freshDir(target);
    writeStudy(test, summary, root, locale);
    console.log(
      `${label(summary.decision.verdict)} · ${summary.eligible}${t(' of ', ' de ')}${summary.total} ${t('matched', 'comparables')} · +${summary.gains} / −${summary.losses}`
    );
    for (const [dimension, row] of Object.entries(summary.dimensions)) {
      console.log(
        `${label(dimension)} · ${label(row.decision.verdict)} · ${row.correct.base} → ${row.correct.skill}${t(' of ', ' de ')}${row.eligible} · +${row.gains} / −${row.losses}`
      );
    }
    console.log(t('Report → ', 'Informe → ') + plain(root) + '/index.html');
    return;
  }
  if (cmd === 'challenge') {
    const dir = prepareChallenge(test, opts.out);
    console.log(
      'Challenge → ' + plain(dir) + '/inputs. Keep the case and map private. See docs/cases.md.'
    );
    return;
  }
  if (cmd === 'input') return process.stdout.write(json(taskInput(validateCase(test), a)));
  let report;
  if (cmd === 'check') {
    const raw = readFileSync(b === '-' ? 0 : b, 'utf8');
    const structured = b.endsWith('.json') || /^\s*[\[{]/.test(raw);
    const { answer, format } = decode(raw, { json: structured, text: opts.text });
    report = evaluate(test, a, answer, opts.trace ? load(opts.trace) : undefined, format);
  } else {
    const traces = (key) => (opts[key] ? load(opts[key]) : undefined);
    report = compare(test, load(a), load(b), traces('before-traces'), traces('after-traces'), {
      decode: true
    });
  }
  const dir = freshDir(opts.out);
  writeReport(dir, report, locale);
  writeWorkspace(dir, [{ test, report }], locale);
  console.log(markdown(report, locale));
  console.log(t('Reports → ', 'Informes → ') + plain(dir) + '/index.html');
  const invalid = (report.after ? [...report.before, ...report.after] : [report]).some(
    (r) => !['valid', 'text'].includes(r.format.kind)
  );
  process.exitCode = invalid ? 3 : report.status === PASS ? 0 : report.status === FAIL ? 1 : 2;
}

try {
  await main();
} catch (error) {
  console.error('Caseflip: ' + plain(error.message));
  process.exitCode = 3;
}
