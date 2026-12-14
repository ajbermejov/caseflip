import { FAIL, PASS, UNKNOWN, result, show } from './results.mjs';

// Compare the effective documents, since the base variant may itself have a patch.
function changes(base, docs) {
  const diff = [];
  for (const id of new Set([...Object.keys(base), ...Object.keys(docs)])) {
    const before = Object.hasOwn(base, id) ? base[id] : null;
    const after = Object.hasOwn(docs, id) ? docs[id] : null;
    if (before !== after) diff.push({ id, before, after });
  }
  return diff;
}

export function adversary(ctx, assess) {
  const { base, docs, fields } = ctx;
  const delta = { base: base.name, changes: changes(base.docs, docs), fields: [] };
  for (const { key, rule, response } of fields) {
    assess(key + '.relation', () => {
      const first = base.rules[key].value;
      const a = base.answers.get(key);
      const b = response?.value;
      const change = first !== rule.value;
      const missing = a === undefined || b === undefined;
      delta.fields.push({
        field: key,
        expected: change ? 'change' : 'stable',
        observed: missing ? 'unknown' : a !== b ? 'change' : 'stable'
      });
      // Correct direction alone is insufficient. Verify both endpoints.
      const status = missing ? UNKNOWN : a === first && b === rule.value ? PASS : FAIL;
      return result(
        status,
        `From ${base.name}: expected ${change ? 'change' : 'stability'} (${show(first)} → ${show(rule.value)}). ` +
          (missing ? 'Missing annotated field.' : `Observed ${show(a)} → ${show(b)}.`)
      );
    });
  }
  ctx.perturbation = delta;
  const count = delta.changes.length;
  return `Compared with ${base.name} across ${count} changed fragment${count === 1 ? '' : 's'}.`;
}
