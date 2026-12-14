// Planted changes to exercise the decision rule. No assistant ran here.
import { cases } from './audit.mjs';
import { study } from '../../src/study.mjs';

export const test = cases.meter;
export function fixture(kind = 'positive') {
  function bundle(wrong = false, alternate = false) {
    return Object.fromEntries(
      Object.entries(test.variants).map(([v, { expect }]) => {
        const fields = Object.fromEntries(
          Object.entries(expect).map(([key, rule]) => [
            key,
            {
              value: wrong && key === 'gross' ? '999' : rule.value,
              citations: [...(rule.supportAny?.[alternate ? 1 : 0] ?? rule.support)]
            }
          ])
        );
        return [v, { fields, proposed: [], reported: [] }];
      })
    );
  }
  const rounds = Array.from({ length: 5 }, (_, i) => {
    const baseline = !['negative', 'tie'].includes(kind);
    const base = bundle(baseline),
      repeat = bundle(kind === 'noise' ? i % 2 === 1 : baseline, true);
    const skill = bundle(kind === 'negative', true);
    if (i === 1 && kind === 'format') skill.p65 = '{broken';
    return { base, repeat, skill };
  });
  return { caseId: test.id, synthetic: true, rounds };
}
export function controls() {
  return Object.fromEntries(
    ['positive', 'negative', 'tie', 'noise', 'format'].map((k) => [k, study(test, fixture(k))])
  );
}
