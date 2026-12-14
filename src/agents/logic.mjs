import { PASS, FAIL, result, show } from './results.mjs';

export function logic({ fields, rules, answer }, assess) {
  for (const { key, rule, response } of fields) {
    assess(key + '.value', () => {
      if (!response) return result(FAIL, 'Required field omitted. Use null to abstain.');
      return result(
        response.value === rule.value ? PASS : FAIL,
        `Expected ${show(rule.value)}, got ${show(response.value)}.`
      );
    });
  }
  for (const key of Object.keys(answer.fields)) {
    if (!Object.hasOwn(rules, key)) {
      assess(key + '.unexpected', () => result(FAIL, 'Unexpected field.'));
    }
  }
  return 'Checked required fields, explicit abstentions and unexpected fields.';
}
