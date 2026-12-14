// Conservative binary bridge for Promptfoo. Keep the tri-state result in reason.
import { evaluate, PASS } from '../../src/engine.mjs';
import { load } from '../../src/examples.mjs';

const test = load(new URL('../../examples/release/case.json', import.meta.url));

export default function assess(output, context) {
  const answer = typeof output === 'string' ? JSON.parse(output) : output;
  const report = evaluate(test, context.vars.variant, answer);
  const pass = report.status === PASS;
  const reasons = report.checks.filter(row => row.status !== PASS)
    .map(row => row.id + ' ' + row.status + ' — ' + row.reason);
  return { pass, score: Number(pass), reason: [report.status, ...reasons].join(' | ') };
}
