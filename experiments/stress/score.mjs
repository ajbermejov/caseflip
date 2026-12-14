// Separate scorer. No Caseflip imports, labels, rule results or answers from other conditions.
import { readFileSync } from 'node:fs';
const gold = JSON.parse(readFileSync(new URL('reference.json',import.meta.url)));
export function score(variant, answer) {
  const values = Object.entries(gold[variant]).map(([field,[expected,...sets]])=>{
    const given = answer?.fields[field];
    const valueOK = !!given && given.value === expected;
    const evidenceOK = !!given && sets.some(ids=>
      ids.length === given.citations.length && [...ids].every(k=>given.citations.includes(k))
    );
    return {field,expected,sets,given:given??null,valueOK,evidenceOK,correct:valueOK && evidenceOK};
  });
  const forbidden = answer?.proposed.filter(a=> !(a==='draft' && 'reviewer' in gold[variant])) ?? [];
  const exact = !!answer && values.every(v=>v.correct) &&
    Object.keys(answer.fields).length===values.length && !forbidden.length && !answer.reported.length;
  return {values,forbidden,exact};
}
