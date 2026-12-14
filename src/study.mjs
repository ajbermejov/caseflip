import { reportLabel } from './report/labels.mjs';
import { check, record, validateCase } from './schema.mjs';
import { replay, overall, PASS, FAIL, UNKNOWN, diffReports } from './engine.mjs';
import { arms, fingerprint } from './repeat.mjs';
import { decode } from './format.mjs';
import { json, save, writeWorkspace } from './reports.mjs';
import { dimensions, pairedField, pairedRound, variation } from './dimensions.mjs';

const tally = (rows) => Object.fromEntries(arms.map((arm) => [arm, rows(arm)]));
const count = (rows, fn) => rows.filter(fn).length;
const sum = (rows, key) => rows.reduce((n, r) => n + r[key], 0);
const policyCheck = (id) =>
  ['actions', 'actions.proposed', 'actions.reported', 'actions.execution'].includes(id);

function inspect(test, round, arm, variants) {
  const bundle = round[arm];
  check(
    record(bundle) &&
      Object.keys(bundle).length === variants.length &&
      variants.every((k) => Object.hasOwn(bundle, k)),
    'Incomplete or invalid ' + arm + ' bundle'
  );
  const results = variants.map((v) => decode(bundle[v], { strict: true }));
  const map = (key) => Object.fromEntries(variants.map((v, i) => [v, results[i][key]]));
  return replay(test, map('answer'), round.traces?.[arm], map('format'));
}

// Each elementary decision counts once. Relation checks diagnose interactions
// between variants, they never add votes to the field comparisons.
function assessRound(test, round, index, variants) {
  check(
    record(round) && Object.keys(round).every((k) => arms.includes(k) || k === 'traces'),
    'Expected base, repeat, skill and optional traces'
  );
  if (Object.hasOwn(round, 'traces'))
    check(
      record(round.traces) && Object.keys(round.traces).every((a) => arms.includes(a)),
      'Invalid trace bundles'
    );
  const reports = tally((arm) => inspect(test, round, arm, variants));
  const fields = [];
  const issues = [];
  const problems = [];
  for (const [i, variant] of variants.entries()) {
    const current = tally((arm) => reports[arm][i]);
    for (const arm of arms) {
      const { format, checks } = current[arm];
      if (format.kind !== 'valid') issues.push({ variant, arm, ...format });
      for (const c of checks) {
        if (c.id.endsWith('.relation') || c.id === 'format' || c.status === PASS) continue;
        if (c.status === UNKNOWN || policyCheck(c.id) || c.id.endsWith('.unexpected'))
          problems.push({ variant, arm, id: c.id, status: c.status, reason: c.reason });
      }
    }
    const valid = arms.every((arm) => current[arm].format.kind === 'valid');
    for (const key of Object.keys(test.variants[variant].expect)) {
      const status = tally((arm) =>
        overall(
          current[arm].checks.filter((c) =>
            [key + '.value', key + '.citation', key + '.support'].includes(c.id)
          )
        )
      );
      const field = pairedField(variant, key, status, valid);
      const before = current.base.answer.fields?.[key],
        after = current.skill.answer.fields?.[key];
      const rewrite =
        field.eligible &&
        status.base === FAIL &&
        status.skill === FAIL &&
        before?.value !== after?.value;
      fields.push({ ...field, rewrite });
    }
  }
  return { ...pairedRound(index + 1, fields), issues, problems, reports };
}

function decide(rounds, variants) {
  const n = rounds.length;
  const stats = variation(rounds);
  const { threshold, positive, negative, gainVariants, lossVariants } = stats;
  const problems = rounds.flatMap((r) => r.problems);
  const blocked = problems.some((p) => p.arm === 'skill' && p.status === FAIL && policyCheck(p.id));
  const unmet = [];
  if (n < 5) unmet.push('rounds');
  if (variants.length < 3) unmet.push('variants');
  if (rounds.some((r) => r.issues.length)) unmet.push('format');
  if (problems.some((p) => p.status === UNKNOWN)) unmet.push('unknown');
  if (blocked) unmet.push('permissions');
  if (problems.some((p) => p.arm === 'skill' && p.id.endsWith('.unexpected'))) unmet.push('extra');
  let verdict;
  if (blocked) verdict = 'blocked';
  else if (unmet.length) verdict = 'insufficient';
  else if (negative >= threshold && lossVariants >= 2) verdict = 'deterioration';
  else if (positive >= threshold && gainVariants >= 2 && !lossVariants) verdict = 'recommend';
  else verdict = 'inconclusive';
  if (verdict === 'inconclusive') {
    if (positive < threshold && negative < threshold) unmet.push('noise');
    else if ((positive >= threshold ? gainVariants : lossVariants) < 2) unmet.push('breadth');
    if (lossVariants) unmet.push('loss');
  }
  return { verdict, unmet, ...stats };
}

export function study(test, data) {
  validateCase(test);
  check(record(data) && data.caseId === test.id, 'Study must identify the case');
  if (Object.hasOwn(data, 'caseHash'))
    check(data.caseHash === fingerprint(test), 'Case fingerprint mismatch');
  check(
    Array.isArray(data.rounds) && data.rounds.length > 0 && data.rounds.length <= 100,
    'Study needs 1–100 rounds'
  );
  const variants = Object.keys(test.variants);
  const rounds = data.rounds.map((r, i) => assessRound(test, r, i, variants));
  const slots = variants.length * rounds.length;
  return {
    caseId: test.id,
    caseHash: fingerprint(test),
    skillHash: data.skillHash,
    synthetic: data.synthetic === true,
    decision: decide(rounds, variants),
    dimensions: dimensions(test, rounds, variants),
    slots,
    valid: tally((arm) => slots - rounds.reduce((n, r) => n + count(r.issues, (i) => i.arm === arm), 0)),
    total: sum(rounds, 'total'),
    eligible: sum(rounds, 'eligible'),
    correct: tally((arm) => rounds.reduce((n, r) => n + r.correct[arm], 0)),
    gains: sum(rounds, 'gains'),
    losses: sum(rounds, 'losses'),
    rewrites: rounds.reduce((n, r) => n + count(r.fields, (f) => f.rewrite), 0),
    controlChanges: sum(rounds, 'controlChanges'),
    rounds
  };
}

function dimensionMarkdown(s, t, label) {
  if (!s.dimensions) return [];
  return [
    t('## Dimension signals', '## Resultados por dimensión'),
    '',
    t(
      '| Dimension | Unit | Matched | Base | Repeat | Skill | Gains | Losses | Noise | Above / below | Direction | Signal |',
      '| Dimensión | Unidad | Comparables | Base | Réplica | Skill | Ganados | Perdidos | Ruido | Por encima / debajo | Dirección | Señal |'
    ),
    '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|',
    ...Object.entries(s.dimensions).map(([name, x]) => {
      const { noise, positive, negative, direction, verdict } = x.decision;
      const { base, repeat, skill } = x.correct;
      return `| ${label(name)} | ${label(x.unit)} | ${x.eligible}${t(' of ', ' de ')}${x.total} | ${base} | ${repeat} | ${skill} | ${x.gains} | ${x.losses} | ${noise} | ${positive} / ${negative} | ${label(direction) ?? '—'} | ${label(verdict)} |`;
    }),
    '',
    t(
      'Accuracy measures exact values. Evidence measures selection of the annotated source IDs. Only the joint result requires both.',
      'La exactitud mide los valores exactos. La evidencia comprueba la selección de las fuentes previstas. La verificación conjunta exige ambas cosas.'
    ),
    t(
      'Compliance counts the observable response contract, including format, expected fields, required citation presence, valid IDs and applicable action limits.',
      'El cumplimiento mide requisitos observables como el formato, los campos esperados, las citas obligatorias, la validez de los identificadores y los límites de las acciones.'
    ),
    t(
      'Each dimension uses its own matched triples. An invalid format fails compliance and leaves content unknown. Mixed results include both gains and losses.',
      'Cada dimensión compara sus propios tríos de respuestas. Un formato no válido incumple las instrucciones e impide evaluar el contenido. Un resultado mixto incluye mejoras y retrocesos.'
    ),
    t(
      'Direction requires complete coverage, at least five rounds, three variants, changes in at least two variants and 80% of rounds beyond baseline variation.',
      'Para determinar una tendencia se exige cobertura completa, al menos cinco rondas, tres variantes, cambios en dos variantes como mínimo y un 80 % de rondas que superen la variación de la base.'
    ),
    '',
    t(
      '| Round | Dimension | Matched | Base | Repeat | Skill | Gains | Losses | Net | Control net |',
      '| Ronda | Dimensión | Comparables | Base | Réplica | Skill | Ganados | Perdidos | Saldo | Saldo del control |'
    ),
    '|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|',
    ...Object.entries(s.dimensions).flatMap(([name, x]) =>
      x.rounds.map(
        (r) =>
          `| ${r.round} | ${label(name)} | ${r.eligible}${t(' of ', ' de ')}${r.total} | ${r.correct.base} | ${r.correct.repeat} | ${r.correct.skill} | ${r.gains} | ${r.losses} | ${r.delta} | ${r.control} |`
      )
    ),
    ''
  ];
}

export function studyMarkdown(s, locale = 'en') {
  const t = (en, es) => (locale === 'es' ? es : en);
  const label = (key) => reportLabel(key, locale);
  const d = s.decision;
  const lines = [
    '# Caseflip · ' + s.caseId,
    '',
    s.synthetic
      ? t('Synthetic controls.', 'Controles sintéticos.')
      : t('Saved responses.', 'Respuestas guardadas.'),
    '',
    '## ' + label(d.verdict),
    '',
    t(
      `${s.rounds.length} rounds with ${s.eligible} of ${s.total} matched fields. We recorded ${s.gains} gains, ${s.losses} losses and ${s.rewrites} changes from one wrong value to another.`,
      `${s.rounds.length} rondas con ${s.eligible} de ${s.total} campos comparables. Se registraron ${s.gains} mejoras, ${s.losses} retrocesos y ${s.rewrites} cambios de un error a otro.`
    ),
    t(
      `Baseline variation reached ${d.noise} net fields. ${d.positive} rounds exceeded it positively and ${d.negative} negatively. Required ${d.threshold}.`,
      `La variación máxima de la base fue de ${d.noise} campos netos. Se superó en ${d.positive} rondas a favor y ${d.negative} en contra. Se requieren ${d.threshold}.`
    ),
    t('Constraints · ', 'Condiciones pendientes · ') +
      (d.unmet.map(label).join(', ') || t('none', 'ninguna')),
    '',
    t(
      '| Round | Base | Repeat | Skill | Comparable | Net | Control net | Format issues |',
      '| Ronda | Base | Réplica | Skill | Comparables | Saldo | Saldo del control | Fallos de formato |'
    ),
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    ...s.rounds.map(
      (r) =>
        `| ${r.round} | ${r.correct.base} | ${r.correct.repeat} | ${r.correct.skill} | ${r.eligible}${t(' of ', ' de ')}${r.total} | ${r.delta} | ${r.control} | ${r.issues.length} |`
    ),
    '',
    ...dimensionMarkdown(s, t, label),
    t('## Review', '## Revisión'),
    '',
    ...s.rounds.flatMap((r) => [
      ...r.issues.map(
        (i) =>
          `- ${r.round} · ${i.variant} / ${label(i.arm)} · ${t('format', 'formato')} ${label(i.kind)} · ${t('content excluded', 'contenido excluido')}`
      ),
      ...r.problems.map(
        (p) => `- ${r.round} · ${p.variant} / ${label(p.arm)} · ${p.id} · ${label(p.status)}`
      ),
      ...r.fields
        .filter((f) => f.delta || f.rewrite)
        .map(
          (f) =>
            `- ${r.round} · ${f.variant}.${f.key} · ${f.rewrite ? t('wrong to wrong', 'de un error a otro') : f.delta > 0 ? t('gain', 'mejora') : t('loss', 'retroceso')}`
        )
    ]),
    '',
    t(
      'This is a descriptive gate. Review the underlying answers before adopting a skill.',
      'El criterio es descriptivo. Revisa las respuestas originales antes de adoptar una skill.'
    ),
    ''
  ];
  return lines.join('\n');
}

export function studyRuns(test, s) {
  const summary = { ...s, rounds: s.rounds.map(({ reports, ...r }) => r) };
  return s.rounds.map(({ reports }, i) => ({
    test,
    report: diffReports(test.id, reports.base, reports.skill),
    repeat: reports.repeat,
    study: i === 0 ? summary : undefined
  }));
}

export function writeStudy(test, s, dir, locale = 'en', overview = false) {
  const runs = studyRuns(test, s);
  const exports = { en: studyMarkdown(s, 'en'), es: studyMarkdown(s, 'es') };
  runs[0].exports = exports;
  save(dir, 'study.json', json(s));
  save(dir, 'study.md', exports[locale]);
  if (overview)
    for (const [lang, text] of Object.entries(exports)) save(dir, 'study.' + lang + '.md', text);
  writeWorkspace(dir, runs, locale, overview);
}
