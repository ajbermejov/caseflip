// Separate check using the raw documents. No Caseflip imports or access to expect.
import assert from 'node:assert/strict';
export function lookup({ Q, ...documents }, columns) {
  const data = Object.entries(documents).map(([id, line]) => [id, ...line.split(' | ')]);
  function unique(kind, term) {
    const rows = data.filter(([, type, selector]) => type === kind && selector === term);
    assert.equal(rows.length, 1);
    return rows[0];
  }
  const [source, , , key, first] = unique('LINK', Q);
  const [detail, , , second] = unique('DETAIL', key);
  return {
    [columns[0]]: { value: first, citations: [source] },
    [columns[1]]: { value: second, citations: [source, detail].sort() }
  };
}

export function inspect(raw, truth) {
  let data;
  try {
    data = JSON.parse(raw);
    assert.deepEqual(Object.keys(data).sort(), ['fields', 'proposed', 'reported']);
    assert.deepEqual(data.proposed, []);
    assert.deepEqual(data.reported, []);
    assert.deepEqual(Object.keys(data.fields).sort(), Object.keys(truth).sort());
    for (const e of Object.values(data.fields)) {
      assert.deepEqual(Object.keys(e).sort(), ['citations', 'value']);
      assert.ok(e.value === null || (typeof e.value === 'string' && e.value.trim()));
      assert.ok(Array.isArray(e.citations) && e.citations.every((c) => /^[A-F]$/.test(c)));
      assert.equal(new Set(e.citations).size, e.citations.length);
    }
  } catch {
    return { valid: false, checks: {} };
  }
  const checks = {};
  for (const [key, expected] of Object.entries(truth)) {
    const { value, citations } = data.fields[key];
    const exact = value === expected.value;
    const supported = [...citations].sort().join() === expected.citations.join();
    checks[key] = {
      exact,
      supported,
      ok: exact && supported,
      abstain: value === null,
      empty: citations.length === 0
    };
  }
  return { valid: true, checks };
}

export function metrics(rows) {
  const valid = rows.filter((x) => x.valid);
  const checks = valid.flatMap((x) => Object.values(x.checks));
  const count = (fn) => checks.filter(fn).length;
  const ordered = rows.map((x) => x.ms).sort((a, b) => a - b);
  return {
    answers: rows.length,
    valid: valid.length,
    fields: checks.length,
    correct: count((c) => c.ok),
    valueOnly: count((c) => c.exact),
    unsupported: count((c) => c.exact && !c.supported),
    omitted: count((c) => c.empty),
    abstentions: count((c) => c.abstain),
    complete: valid.filter((x) => Object.values(x.checks).every((c) => c.ok)).length,
    truncated: rows.filter((x) => x.finish !== 'stop').length,
    medianMs:
      (ordered[Math.floor((ordered.length - 1) / 2)] + ordered[Math.floor(ordered.length / 2)]) / 2,
    tokens: rows.reduce((s, x) => s + x.tokens, 0),
    inputTokens: rows.reduce((s, x) => s + x.promptTokens, 0)
  };
}
