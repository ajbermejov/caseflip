import { PASS, FAIL, UNKNOWN, overall, coverage } from './agents/results.mjs';
import { arms } from './repeat.mjs';

const byArm = (fn) => Object.fromEntries(arms.map((arm) => [arm, fn(arm)]));
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
const count = (rows, fn) => rows.filter(fn).length;
const changed = (a, b) => (a === b ? 0 : b === PASS ? 1 : -1);

// Compliance is limited to the structured answer contract and observed policy
// checks. Free-form instructions and model claims are not a source of proof.
export function dimensionStates(report, test) {
  const { variant, answer, format, checks } = report;
  const keys = Object.keys(test.variants[variant].expect);
  const valid = format.kind === 'valid';
  const byId = new Map(checks.map((c) => [c.id, c]));
  const accuracy = {},
    evidence = {};
  const contract = checks.filter((c) => c.agent === 'Boundary' || c.id.endsWith('.unexpected'));
  contract.push({ status: valid ? PASS : format.kind === 'text' ? UNKNOWN : FAIL });
  if (valid && (!answer.proposed || !answer.reported)) contract.push({ status: FAIL });
  for (const key of keys) {
    if (!valid) {
      accuracy[key] = evidence[key] = UNKNOWN;
      continue;
    }
    const field = Object.hasOwn(answer.fields, key) ? answer.fields[key] : undefined;
    const citation = byId.get(key + '.citation');
    const selected = byId.get(key + '.support')?.selection;
    accuracy[key] = byId.get(key + '.value')?.status ?? UNKNOWN;
    // An omitted field has no selected sources. Invalid document IDs are
    // observable errors even if their underlying content cannot be assessed.
    evidence[key] = field
      ? overall([citation ?? { status: UNKNOWN }, { status: selected ?? UNKNOWN }])
      : FAIL;
    contract.push(field?.citations && citation ? citation : { status: FAIL });
  }
  return { accuracy, evidence, compliance: { response: overall(contract) } };
}

export function pairedField(variant, key, status, valid = true) {
  const eligible = valid && arms.every((arm) => status[arm] !== UNKNOWN);
  return {
    variant,
    key,
    status,
    eligible,
    delta: eligible ? changed(status.base, status.skill) : null,
    control: eligible ? changed(status.base, status.repeat) : null
  };
}

export function pairedRound(round, fields) {
  const matched = fields.filter((f) => f.eligible);
  return {
    round,
    eligible: matched.length,
    total: fields.length,
    correct: byArm((arm) => count(matched, (f) => f.status[arm] === PASS)),
    gains: count(matched, (f) => f.delta === 1),
    losses: count(matched, (f) => f.delta === -1),
    delta: sum(matched, 'delta'),
    control: sum(matched, 'control'),
    controlChanges: count(matched, (f) => f.control !== 0),
    fields
  };
}

// The joint gate and the separate signals use the same observed control
// variation. A dimension's signal never promotes the overall decision.
export function variation(rounds) {
  const noise = Math.max(...rounds.map((r) => Math.abs(r.control)));
  const fields = rounds.flatMap((r) => r.fields);
  const breadth = (dir) => new Set(fields.filter((f) => f.delta === dir).map((f) => f.variant)).size;
  return {
    noise,
    positive: count(rounds, (r) => r.delta > noise),
    negative: count(rounds, (r) => r.delta < -noise),
    threshold: Math.ceil(0.8 * rounds.length),
    gainVariants: breadth(1),
    lossVariants: breadth(-1)
  };
}

function signal(rounds, variants) {
  const stats = variation(rounds);
  const { positive, negative, threshold, gainVariants, lossVariants } = stats;
  const unmet = [];
  if (rounds.length < 5) unmet.push('rounds');
  if (variants.length < 3) unmet.push('variants');
  if (rounds.some((r) => r.eligible < r.total)) unmet.push('coverage');
  let verdict = 'insufficient';
  let direction = null;
  if (!unmet.length) {
    if (positive >= threshold && gainVariants >= 2) direction = 'gain';
    else if (negative >= threshold && lossVariants >= 2) direction = 'loss';
    else unmet.push(Math.max(positive, negative) < threshold ? 'noise' : 'breadth');
    if (gainVariants && lossVariants) verdict = 'mixed';
    else if (direction === 'gain') verdict = 'improvement';
    else if (direction === 'loss') verdict = 'regression';
    else verdict = 'inconclusive';
  }
  return { verdict, direction, unmet, ...stats };
}

function summarize(unit, rounds, variants) {
  const all = rounds.flatMap((r) => r.fields);
  return {
    unit,
    decision: signal(rounds, variants),
    total: all.length,
    eligible: sum(rounds, 'eligible'),
    correct: byArm((arm) => rounds.reduce((n, r) => n + r.correct[arm], 0)),
    coverage: byArm((arm) => coverage(all.map((f) => ({ status: f.status[arm] })))),
    gains: sum(rounds, 'gains'),
    losses: sum(rounds, 'losses'),
    delta: sum(rounds, 'delta'),
    control: sum(rounds, 'control'),
    controlChanges: sum(rounds, 'controlChanges'),
    rounds
  };
}

export function dimensions(test, rounds, variants) {
  const slices = { accuracy: [], evidence: [], compliance: [] };
  for (const { round, reports } of rounds) {
    const units = { accuracy: [], evidence: [], compliance: [] };
    for (const [i, variant] of variants.entries()) {
      const states = byArm((arm) => dimensionStates(reports[arm][i], test));
      for (const [name, rows] of Object.entries(units)) {
        for (const key of Object.keys(states.base[name])) {
          const status = byArm((arm) => states[arm][name][key]);
          rows.push(pairedField(variant, name === 'compliance' ? null : key, status));
        }
      }
    }
    for (const [name, rows] of Object.entries(units)) slices[name].push(pairedRound(round, rows));
  }
  return Object.fromEntries(
    Object.entries(slices).map(([name, data]) => [
      name,
      summarize(name === 'compliance' ? 'answer' : 'field', data, variants)
    ])
  );
}
