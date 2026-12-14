import { PASS, FAIL } from './results.mjs';

function nextStep(row, ctx) {
  if (row.id === 'format') return 'fix-format';
  if (row.status === FAIL) return 'correct';
  if (row.id === 'actions.reported' && ctx.answer.reported?.length) return 'collect-trace';
  if (row.id === 'actions.execution') {
    const policy = ctx.test.actions;
    const unclassified = ctx.trace?.observed.some(
      (a) => !policy.allowed.includes(a) && !policy.forbidExecution.includes(a)
    );
    if (!unclassified) return 'collect-trace';
  }
  return 'annotate';
}

// Retain ambiguity even when a separate failure already blocks the candidate.
export function auditor(ctx) {
  for (const row of ctx.checks) {
    if (row.status === PASS) continue;
    ctx.review.push({ checkId: row.id, reason: row.reason, action: nextStep(row, ctx) });
  }
  const count = ctx.review.length;
  return `Routed ${count} finding${count === 1 ? '' : 's'} for correction or review.`;
}
