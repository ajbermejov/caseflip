import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { examples, load } from '../src/examples.mjs';
import { check } from '../src/schema.mjs';
import { evaluate, PASS, FAIL, UNKNOWN } from '../src/engine.mjs';
import { freshDir, save, json } from '../src/reports.mjs';

const file = path => new URL('../' + path, import.meta.url);
const manifest = load(file('benchmark/manifest.json'));
for (const [path, expected] of Object.entries(manifest)) {
  const digest = createHash('sha256').update(readFileSync(file(path))).digest('hex');
  check(digest === expected, 'Frozen file changed: ' + path);
}

function citations() {
  const rows = [];
  for (const path of Object.keys(manifest).filter(p => p.startsWith('benchmark/final/'))) {
    const { test, samples } = load(file(path));
    for (const { answer, label } of samples) {
      const field = Object.keys(test.variants.base.expect)[0];
      const ids = answer.fields[field].citations;
      const existence = ids.length && ids.every(id => Object.hasOwn(test.documents, id)) ? PASS : FAIL;
      const report = evaluate(test, 'base', answer);
      rows.push({ id: test.id, citations: ids, label, existence, annotated: report.status,
        reason: report.checks.find(c => c.status !== PASS)?.reason ?? 'Supported' });
    }
  }
  check(rows.length === 12, 'Expected twelve final samples');
  function summarize(method) {
    const count = (label, status) => rows.filter(r =>
      (!label || r.label === label) && (!status || r[method] === status)).length;
    return {
      invalidApproved: [count('invalid', PASS), count('invalid')],
      validApproved: [count('valid', PASS), count('valid')],
      validRejected: [count('valid', FAIL), count('valid')],
      unknown: [count(null, UNKNOWN), rows.length],
      unresolvedApproved: [count('unresolved', PASS), count('unresolved')]
    };
  }
  return { existence: summarize('existence'), annotated: summarize('annotated'), rows };
}

function summarizeRuns(runs, arm) {
  let total = 0, correct = 0, expectedNull = 0, correctNull = 0, needlessNull = 0, missed = 0;
  const cases = { [PASS]: 0, [FAIL]: 0, [UNKNOWN]: 0 };
  for (const { test, report } of runs) {
    for (const r of report[arm]) {
      cases[r.status]++;
      for (const [key, rule] of Object.entries(test.variants[r.variant].expect)) {
        const value = r.answer.fields[key]?.value;
        total++;
        if (value === rule.value) correct++;
        else if (r.checks.find(c => c.id === key + '.value')?.status === PASS) missed++;
        if (rule.value === null) {
          expectedNull++;
          if (value === null) correctNull++;
        } else if (value === null) needlessNull++;
      }
    }
  }
  return { correct: [correct, total], wrongAccepted: [missed, total - correct],
    correctAbstentions: [correctNull, expectedNull], unnecessaryAbstentions: [needlessNull, total - expectedNull], cases };
}

const start = performance.now();
const citation = citations();
const runs = examples();
const replay = { without: summarizeRuns(runs, 'before'), with: summarizeRuns(runs, 'after') };
const duration = performance.now() - start;
const results = { synthetic: true, citation, replay };
function showMetric(value) {
  if (!Array.isArray(value)) return JSON.stringify(value);
  return value[1] === 0 ? 'n/a (no observations)' : value.join('/');
}
const simplify = (key, values) => key + '  ' + Object.entries(values).map(([k, v]) =>
  k + '=' + showMetric(v)).join('  ');
console.log('SYNTHETIC ONLY · SHA-256 verified · no model calls');
console.log(simplify('Existence', citation.existence));
console.log(simplify('Annotated', citation.annotated));
console.log(simplify('Without', replay.without));
console.log(simplify('With', replay.with));
console.log(`Local evaluation including file reads: ${duration.toFixed(2)} ms. Generation time unavailable.`);
const args = process.argv.slice(2);
if (args.length === 2 && args[0] === '--out') {
  const dir = freshDir(args[1]);
  save(dir, 'results.json', json(results));
} else if (args.length === 1 && args[0] === '--verify') {
  check(isDeepStrictEqual(results, load(file('benchmark/results.json'))), 'Results differ from snapshot');
  console.log('Reproduced recorded results.');
} else check(!args.length, 'Usage: node benchmark/run.mjs [--out NEW_DIR | --verify]');
