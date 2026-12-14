import { PASS, FAIL, overall } from './results.mjs';

// Restore input field order independently of specialist execution order.
export function reporter(ctx) {
  const { test, name, answer, trace, checks } = ctx;
  const byId = new Map(checks.map((row) => [row.id, row]));
  const ordered = [];
  for (const { key } of ctx.fields) {
    for (const suffix of ['value', 'citation', 'support']) {
      const id = key + '.' + suffix;
      if (byId.has(id)) ordered.push(byId.get(id));
      byId.delete(id);
    }
  }
  ordered.push(...byId.values());
  const status = overall(ordered);
  ctx.report = {
    caseId: test.id,
    variant: name,
    status,
    format: ctx.format,
    answer,
    trace,
    checks: ordered
  };
  ctx.route = status === PASS ? 'accept' : status === FAIL ? 'block' : 'review';
  return `Prepared ${ordered.length} check${ordered.length === 1 ? '' : 's'}. Route: ${ctx.route}.`;
}
