import { validateAnswer, check } from './schema.mjs';

// Keep unparseable content intact. A format problem has no factual verdict.
export function decode(raw, { strict = false, text = false, json = false } = {}) {
  const issue = (kind, message) => ({
    answer: typeof raw === 'string' ? raw : JSON.stringify(raw),
    format: { kind, message }
  });
  let answer = raw;
  if (typeof raw === 'string') {
    if (!raw.trim()) return issue('empty', 'No response received.');
    if (text || (!strict && !json && !/^\s*[\[{]/.test(raw))) {
      return issue('text', 'Text preserved. Annotate fields, citations and actions to score it.');
    }
    try {
      answer = JSON.parse(raw);
    } catch (error) {
      return issue('syntax', error.message);
    }
  }
  try {
    validateAnswer(answer);
    if (strict) {
      check(answer.proposed && answer.reported, 'Missing proposed or reported list');
      for (const [field, entry] of Object.entries(answer.fields)) {
        check(entry.citations, 'Missing citations list for ' + field);
      }
    }
    return { answer, format: { kind: 'valid' } };
  } catch (error) {
    return issue('schema', error.message);
  }
}

export function formatBundle(bundle) {
  const entries = Object.entries(bundle).map(([v, raw]) => [v, decode(raw)]);
  return {
    answers: Object.fromEntries(entries.map(([v, x]) => [v, x.answer])),
    formats: Object.fromEntries(entries.map(([v, x]) => [v, x.format]))
  };
}
