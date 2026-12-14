export const PASS = 'verified',
  FAIL = 'failed',
  UNKNOWN = 'unverifiable';

export const result = (status, reason) => ({ status, reason });
export const show = (value) => (value === null ? 'abstain' : JSON.stringify(value));
export const overall = (rows) =>
  rows.some((r) => r.status === FAIL)
    ? FAIL
    : rows.length && rows.every((r) => r.status === PASS)
      ? PASS
      : UNKNOWN;

// Resolved includes both pass and fail. Never turn a skipped stage into a pass.
export function coverage(rows) {
  const count = { total: rows.length, verified: 0, failed: 0, unverifiable: 0 };
  for (const { status } of rows) count[status]++;
  const resolved = count.verified + count.failed;
  return { ...count, resolved, ratio: count.total ? resolved / count.total : null };
}
