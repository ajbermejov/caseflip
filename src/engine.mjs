import { replay } from './orchestrator.mjs';
import { PASS, UNKNOWN, overall } from './agents/results.mjs';
import { formatBundle } from './format.mjs';

export { evaluate, replay } from './orchestrator.mjs';
export { PASS, FAIL, UNKNOWN, overall } from './agents/results.mjs';

export function compare(test, before, after, beforeTraces, afterTraces, options = {}) {
  const leftBundle = options.decode ? formatBundle(before) : { answers: before };
  const rightBundle = options.decode ? formatBundle(after) : { answers: after };
  const a = replay(test, leftBundle.answers, beforeTraces, leftBundle.formats);
  const b = replay(test, rightBundle.answers, afterTraces, rightBundle.formats);
  return diffReports(test.id, a, b);
}

export function diffReports(caseId, a, b) {
  const changes = [];
  for (const [i, report] of a.entries()) {
    const left = new Map(report.checks.map((r) => [r.id, r.status]));
    const right = new Map(b[i].checks.map((r) => [r.id, r.status]));
    for (const id of new Set([...left.keys(), ...right.keys()])) {
      const from = left.get(id) ?? UNKNOWN,
        to = right.get(id) ?? UNKNOWN;
      if (from === to) continue;
      const kind =
        from === UNKNOWN
          ? 'coverage gained'
          : to === UNKNOWN
            ? 'coverage lost'
            : to === PASS
              ? 'improvement'
              : 'regression';
      changes.push({ variant: report.variant, id, from, to, kind });
    }
  }
  return { caseId, status: overall(b), before: a, after: b, changes };
}
