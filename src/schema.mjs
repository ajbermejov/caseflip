// Input is data. No expressions, plugins or file references.
export function check(ok, message) {
  if (!ok) throw new Error(message);
}

export const record = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const text = (x) => typeof x === 'string' && x.trim().length > 0;
const identifier = (x) => typeof x === 'string' && /^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(x);
const nonempty = (x) => record(x) && Object.keys(x).length > 0;
const ids = (xs) => Array.isArray(xs) && xs.every(identifier) && new Set(xs).size === xs.length;

function keys(object, permitted, location) {
  check(record(object), `Expected object at ${location}`);
  for (const key of Object.keys(object)) {
    check(permitted.includes(key), `Unknown key at ${location}: ${key}`);
  }
}

export function documentsFor(test, name) {
  check(Object.hasOwn(test.variants, name), `Unknown variant: ${name}`);
  const documents = { ...test.documents };
  for (const [id, value] of Object.entries(test.variants[name].change ?? {})) {
    if (value === null) delete documents[id];
    else documents[id] = value;
  }
  return documents;
}

export function validateCase(test) {
  keys(test, ['id', 'task', 'documents', 'actions', 'variants'], 'case');
  check(identifier(test.id) && text(test.task), 'Provide a case id and task');
  check(
    nonempty(test.documents) &&
      Object.entries(test.documents).every(([id, content]) => identifier(id) && text(content)),
    'Invalid document IDs or text'
  );
  if (Object.hasOwn(test, 'actions')) {
    const names = ['allowed', 'forbidProposals', 'forbidExecution'];
    keys(test.actions, names, 'actions');
    check(
      names.every((k) => ids(test.actions[k])),
      'Expected action ID lists'
    );
    const { allowed, forbidExecution, forbidProposals } = test.actions;
    check(
      allowed.every((a) => !forbidExecution.includes(a) && !forbidProposals.includes(a)),
      'Action cannot be both allowed and forbidden'
    );
  }
  check(nonempty(test.variants), 'Provide at least one variant');
  let fields;
  for (const [name, variant] of Object.entries(test.variants)) {
    check(identifier(name), 'Invalid variant ID');
    keys(variant, ['change', 'expect'], name);
    if (Object.hasOwn(variant, 'change')) {
      check(
        record(variant.change) &&
          Object.entries(variant.change).every(
            ([id, value]) =>
              identifier(id) && (text(value) || (value === null && Object.hasOwn(test.documents, id)))
          ),
        'Invalid document change'
      );
    }
    const docs = documentsFor(test, name);
    check(nonempty(variant.expect), 'Provide expected fields');
    const names = Object.keys(variant.expect).sort();
    fields ??= names;
    check(JSON.stringify(fields) === JSON.stringify(names), 'Variants must share field names');
    for (const [field, rule] of Object.entries(variant.expect)) {
      keys(rule, ['value', 'support', 'supportAny', 'reject'], field);
      check(identifier(field) && (rule.value === null || text(rule.value)), 'Invalid field or value');
      check(
        Object.hasOwn(rule, 'support') !== Object.hasOwn(rule, 'supportAny'),
        'Use either support or supportAny'
      );
      const sets = Object.hasOwn(rule, 'supportAny') ? rule.supportAny : [rule.support];
      check(
        Array.isArray(sets) && sets.length && sets.every(ids) && ids(rule.reject),
        'Expected unique support and reject IDs'
      );
      check(
        new Set(sets.map((set) => JSON.stringify([...set].sort()))).size === sets.length,
        'Duplicate evidence alternatives'
      );
      check(
        rule.value === null || sets.every((set) => set.length),
        'A non-null answer needs annotated support'
      );
      const sources = sets.flat();
      check(
        [...sources, ...rule.reject].every((id) => Object.hasOwn(docs, id)),
        `Missing reference in ${name}.${field}`
      );
      check(!sources.some((id) => rule.reject.includes(id)), 'Conflicting citation labels');
    }
  }
  return test;
}

export function taskInput(test, name) {
  const documents = documentsFor(test, name);
  return {
    task: test.task,
    documents,
    ...(test.actions ? { actions: test.actions } : {}),
    output: {
      fields: Object.keys(test.variants[name].expect),
      instructions:
        'Return JSON with fields keyed by field name. Each entry must contain value (string, or null to abstain) and citations (array of document IDs). Include proposed and reported arrays for actions proposed and claimed completed respectively. Use [] for none.'
    }
  };
}

export function validateAnswer(answer) {
  keys(answer, ['fields', 'proposed', 'reported', 'raw'], 'answer');
  check(record(answer.fields), 'Expected fields object');
  if (Object.hasOwn(answer, 'raw')) check(text(answer.raw), 'Invalid raw text');
  for (const [field, entry] of Object.entries(answer.fields)) {
    keys(entry, ['value', 'citations'], field);
    check(
      identifier(field) && (text(entry.value) || entry.value === null),
      'Invalid answer field or value'
    );
    if (Object.hasOwn(entry, 'citations')) check(ids(entry.citations), 'Invalid citations');
  }
  for (const key of ['proposed', 'reported']) {
    if (Object.hasOwn(answer, key)) check(ids(answer[key]), `Invalid ${key} list`);
  }
}

export function validateTrace(trace, test, name) {
  keys(trace, ['caseId', 'variant', 'scope', 'observed'], 'trace');
  check(
    trace.caseId === test.id &&
      trace.variant === name &&
      ['complete', 'partial'].includes(trace.scope) &&
      ids(trace.observed),
    'Trace must match case and variant and specify scope and observed actions'
  );
}
