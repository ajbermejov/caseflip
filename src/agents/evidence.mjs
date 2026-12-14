import { PASS, FAIL, UNKNOWN, result } from './results.mjs';

// Compare the cited IDs to the annotated alternatives independently of the
// answer's value. A correct source set cannot establish a wrong answer.
function selection(rule, docs, citations, hasEvidence) {
  const { reject } = rule;
  const sets = rule.supportAny ?? [rule.support];
  const support = sets.flat();
  const rejected = citations.filter((id) => reject.includes(id));
  const pending = citations.filter(
    (id) => Object.hasOwn(docs, id) && !support.includes(id) && !reject.includes(id)
  );
  const needed = support.filter((id) => !citations.includes(id));
  const options = sets.map((set) => '[' + set.join(', ') + ']').join(' or ');
  const wanted = rule.supportAny ? options : needed.map((id) => `[${id}] ${docs[id]}`).join(' · ');
  if (rejected.length) {
    return result(
      FAIL,
      `Irrelevant citation: ${rejected.join(', ')}. ${wanted ? 'Required: ' + wanted : 'It cannot justify this field.'}`
    );
  }
  if (!hasEvidence) {
    if (!citations.length) {
      return result(FAIL, 'Required citation omitted.' + (wanted ? ' Required: ' + wanted : ''));
    }
    return result(UNKNOWN, 'Evidence cannot be assessed.' + (wanted ? ' Required: ' + wanted : ''));
  }
  const annotated = citations.filter((id) => support.includes(id));
  if (rule.supportAny && !sets.some((set) => annotated.every((id) => set.includes(id)))) {
    return result(FAIL, 'Mixed evidence sets. Use exactly one of ' + options + '.');
  }
  if (pending.length) {
    return result(
      UNKNOWN,
      `Human review needed for ${pending.join(', ')}.` + (wanted ? ' Expected: ' + wanted : '')
    );
  }
  if (rule.supportAny) {
    const match = sets.find(
      (set) => set.length === citations.length && set.every((id) => citations.includes(id))
    );
    return match
      ? result(PASS, 'Matched evidence set [' + match.join(', ') + '].')
      : result(FAIL, 'Incomplete support. Use exactly one of ' + options + '.');
  }
  if (needed.length) return result(FAIL, 'Incomplete support. Required: ' + wanted);
  return result(PASS, support.length ? 'All annotated sources supplied.' : 'Expected abstention.');
}

export function evidence({ fields, docs }, assess) {
  for (const { key, rule, response } of fields) {
    if (!response) continue;
    const { value, citations = [] } = response;
    const citation = assess(key + '.citation', () => {
      const missing = citations.some((id) => !Object.hasOwn(docs, id));
      const excerpts = citations
        .map((id) => `[${id}] ${Object.hasOwn(docs, id) ? docs[id] : 'missing'}`)
        .join(' · ');
      const required = (rule.supportAny ?? [rule.support]).every((set) => set.length) || value !== null;
      return result(
        missing || (required && !citations.length) ? FAIL : PASS,
        excerpts ||
          (required ? 'Required citation omitted.' : 'No citation required for this abstention.')
      );
    });
    assess(key + '.support', () => {
      const selected = selection(rule, docs, citations, citation.status === PASS);
      const verdict =
        selected.status === PASS && value !== rule.value
          ? result(FAIL, 'The cited IDs match the key but do not establish the supplied value.')
          : selected;
      return { ...verdict, selection: selected.status };
    });
  }
  return 'Checked document IDs and annotated support separately.';
}
