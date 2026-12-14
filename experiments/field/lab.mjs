// Public entry point for the saved local-assistant experiment.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { html } from './explorer.mjs';
import assert from 'node:assert/strict';
import { ablate, writeAblation } from '../../src/ablation.mjs';
import { fingerprint } from '../../src/repeat.mjs';
import { dimensionStates } from '../../src/dimensions.mjs';
import { freshDir, save, json, plain } from '../../src/reports.mjs';
import { writeStudy } from '../../src/study.mjs';
import { evaluate } from './score.mjs';
import { verify as verifyActivation } from '../activation/verify.mjs';
import { plan as pilotPlan } from '../activation/pilot.mjs';
import { cases, arms, modelInfo, fields, rounds, options, suites, grammar } from './design.mjs';
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const version = JSON.parse(read('../../package.json')).version;
const archive = JSON.parse(read('baseline.json'));
const parts = {
  base: [],
  'evidence-check': ['evidence-check'],
  'trace-joins': ['trace-joins'],
  'index-only': ['table'],
  'index-joins': ['table', 'instructions']
};
const map = (list, fn) => Object.fromEntries(list.map((k) => [k, fn(k)]));
const dimensions = ['accuracy', 'evidence', 'compliance'];

export function componentDesign(model, suite, recordings) {
  const test = cases[suite];
  const keys = Object.keys(test.variants);
  const rows = new Map(
    recordings.filter((x) => x.model === model && x.suite === suite).map((x) => [x.id, x])
  );
  const packets = (arm) =>
    rounds.map((id) => {
      const byVariant = (key) => map(keys, (v) => rows.get([suite, v, id, arm].join('/'))[key]);
      return { id, answers: byVariant('raw'), seeds: byVariant('seed') };
    });
  return {
    caseId: suite,
    caseHash: fingerprint(test),
    synthetic: false,
    conditions: Object.entries(parts).map(([id, components]) => ({
      id,
      components,
      model: modelInfo[model].name,
      configuration: fingerprint({
        weights: modelInfo[model].sha256,
        grammar: grammar(fields[suite]),
        options
      }),
      rounds: packets(id),
      ...(id === 'base' ? { repeat: packets('repeat') } : {})
    }))
  };
}
const compact = (r) => ({ ...r, rounds: r.rounds.map(({ fields, ...rest }) => rest) });
function contrastData(results) {
  const groups = {};
  for (const model of Object.keys(modelInfo))
    for (const suite of suites) {
      const id = model + '-' + suite;
      const design = componentDesign(model, suite, results.recordings);
      const analysis = ablate(cases[suite], design);
      const counts = analysis.contrasts.map((c) => ({
        ...c,
        overall: compact(c.overall),
        dimensions: map(dimensions, (k) => compact(c.dimensions[k]))
      }));
      groups[id] = { design, analysis, web: { contrasts: counts, unisolated: analysis.unisolated } };
    }
  return groups;
}
function pack({ trials, summary: s, recordings }, groups, activation) {
  const answers = {};
  for (const x of recordings) {
    const { model, suite, arm, variant, round, ms, seed, raw } = x;
    const set = trials.find(
      (t) =>
        t.id === model + '-' + suite + '-' + (['base', 'repeat'].includes(arm) ? 'index-joins' : arm)
    );
    const packet = set.study.rounds[round - 1].reports[
      ['base', 'repeat'].includes(arm) ? arm : 'skill'
    ].find((y) => y.variant === variant);
    const analyzed = dimensionStates(packet, set.test);
    const score = map(fields[suite], (k) => {
      if (!x.valid) return 'invalid';
      const f = packet.checks.filter((t) =>
        [k + '.value', k + '.citation', k + '.support'].includes(t.id)
      );
      const exact = analyzed.accuracy[k] === 'verified',
        yes = f.every((t) => t.status === 'verified');
      assert.equal(x.checks[k].ok, yes);
      assert.equal(x.checks[k].exact, exact);
      assert.equal(x.checks[k].supported, analyzed.evidence[k] === 'verified');
      return yes ? 'ok' : exact ? 'part' : 'miss';
    });
    if (s.archived) {
      // With this grammar there are no actions and all citations are known IDs.
      const obeys = Object.values(x.checks).every((c) => !c.empty);
      assert.equal(analyzed.compliance.response, obeys ? 'verified' : 'failed');
    }
    answers[[model, suite, arm, variant, round].join('/')] = {
      raw,
      ms,
      seed,
      score,
      valid: x.valid,
      route: packet.orchestration.route,
      agents: packet.orchestration.agents.map(({ id, state, coverage: c }) => [
        id,
        state,
        c.verified,
        c.failed,
        c.unverifiable
      ]),
      checks: packet.checks.map(({ agent, id, status }) => [agent, id, status])
    };
  }
  assert.equal(Object.keys(answers).length, 720);
  return {
    cases,
    arms,
    fields,
    answers,
    models: map(Object.keys(modelInfo), (m) => modelInfo[m].name),
    comparisons: s.comparisons,
    archived: s.archived,
    groups: map(Object.keys(groups), (k) => groups[k].web),
    activation
  };
}
const labels = { accuracy: 'Exactitud', evidence: 'Selección de fuentes', compliance: 'Cumplimiento' };
const display = {
  recommend: 'Recomendar',
  deterioration: 'Deterioro',
  improvement: 'Mejora',
  regression: 'Regresión',
  mixed: 'Mixto',
  inconclusive: 'Sin conclusión',
  insufficient: 'Evidencia insuficiente',
  blocked: 'Bloqueado',
  descriptive: 'Descriptivo'
};
function markdown(s, groups) {
  const signed = (n) => (n > 0 ? '+' + n : String(n));
  const format = (r) => r.correct.base + ' → ' + r.correct.skill + ' / ' + r.eligible;
  return [
    '# Caseflip ' + version + ' · ' + (s.archived ? 'Respuestas locales archivadas' : 'Nueva recogida'),
    '',
    s.totals.answers +
      ' respuestas · ' +
      s.totals.valid +
      ' válidas · ' +
      s.totals.omitted +
      ' campos sin citas · ' +
      s.discrepancies.length +
      ' discrepancias con la comprobación auxiliar.',
    '',
    '## Verificación conjunta',
    '',
    'El criterio global exige el valor correcto y el respaldo exacto. Los casos 04–06 se reservaron para el final. Las tres skills y el control adicional comparten la ejecución sin skill y su réplica.',
    '',
    '| Estudio | Base → condición / campos | Ganados | Perdidos | Reserva Δ | Decisión |',
    '|---|---:|---:|---:|---:|---|',
    ...s.comparisons.map(
      (c) =>
        `| [${c.id}](${c.id}/index.html) | ${format(c.full)} | ${c.full.gains} | ${c.full.losses} | ${signed(c.reserved.net)} | ${display[c.full.decision.verdict]} |`
    ),
    '',
    '## Resultados parciales',
    '',
    'Exactitud y selección de fuentes cuentan campos. Cumplimiento cuenta respuestas y solo cubre requisitos observables. La selección mide si se eligieron las referencias previstas, aunque el valor sea incorrecto. Ninguna de estas medidas por separado aprueba una skill.',
    '',
    '| Estudio | Dimensión | Base → condición / comparables | Ganados | Perdidos | Rondas sobre el ruido (+ / −) | Señal |',
    '|---|---|---:|---:|---:|---:|---|',
    ...s.comparisons.flatMap((c) =>
      dimensions.map((k) => {
        const r = c.full.dimensions[k];
        return `| ${c.id} | ${labels[k]} | ${format(r)} | ${r.gains} | ${r.losses} | ${r.decision.positive} / ${r.decision.negative} | ${display[r.decision.verdict]} |`;
      })
    ),
    '',
    '## Componentes',
    '',
    'Cada fila compara dos condiciones que difieren en un único componente. Sin una segunda ejecución del control exacto se informa de la diferencia observada sin estimar el ruido. Falta la condición con instrucciones de index-joins sin tabla, así que no se puede aislar la aportación de la tabla en presencia de ese texto.',
    '',
    '| Grupo | Cambio | Exactitud Δ | Fuentes Δ | Cumplimiento Δ | Conjunto Δ | Decisión |',
    '|---|---|---:|---:|---:|---:|---|',
    ...Object.entries(groups).flatMap(([id, g]) =>
      g.analysis.contrasts.map(
        (c) =>
          `| [${id}](${id}/index.html) | ${c.from} → ${c.to} | ${dimensions.map((k) => signed(c.dimensions[k].delta)).join(' | ')} | ${signed(c.overall.delta)} | ${display[c.decision.verdict]} |`
      )
    ),
    '',
    'Los modelos pequeños respondieron en inglés con salida JSON restringida, en tareas de cruce de datos públicos. La prueba principal usa instrucciones insertadas. Los casos, campos y rondas relacionados no son observaciones independientes. Las reglas son descriptivas.',
    '',
    '## Piloto independiente de selección de herramientas',
    '',
    'Apple SystemLanguageModel seleccionó la política adecuada en ' +
      s.activation.auto.expectedOnly +
      '/' +
      s.activation.auto.positive +
      ' intentos positivos. Activaciones innecesarias en controles negativos · ' +
      s.activation.auto.falseActivations +
      '/' +
      s.activation.auto.negative +
      '. Aciertos de etiqueta exacta sobre 12 intentos por condición · base ' +
      s.activation.answers.base.correct +
      ', automática ' +
      s.activation.answers.auto.correct +
      ', forzada ' +
      s.activation.answers.forced.correct +
      '. El adaptador registró las invocaciones. Este piloto no acredita la detección nativa de archivos SKILL.md.',
    '',
    '[Mapa interactivo](index.html) · [Resultados legibles por máquina](results.json) · [Protocolo previo](PLAN.md)',
    ''
  ].join('\n');
}

export function renderLab(path, source) {
  const results = evaluate(source);
  const { trials, summary: s } = results;
  assert.deepEqual(s.discrepancies, []);
  const groups = contrastData(results);
  if (s.archived) {
    for (const [m, x] of Object.entries(s.dataset)) assert.equal(x.sha256, archive.sha256[m]);
    s.prior = archive;
    for (const c of s.comparisons) assert.deepEqual(c.full.correct, archive.verdicts[c.id].correct);
  }
  s.components = map(Object.keys(groups), (k) => groups[k].web);
  s.activation = verifyActivation();
  const records = read('../activation/recordings.jsonl')
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  const data = pack(results, groups, { ...s.activation, tests: pilotPlan.cases, records });
  const page = html(data);
  const dir = freshDir(path);
  save(dir, 'index.html', page);
  save(dir, 'results.json', json(s));
  save(dir, 'results.md', markdown(s, groups));
  for (const name of ['PLAN.md', 'plan.json', 'facts.json']) save(dir, name, read(name));
  for (const { id, test, study } of trials) writeStudy(test, study, freshDir(join(dir, id)), 'es', true);
  for (const [id, g] of Object.entries(groups)) {
    const d = freshDir(join(dir, id));
    save(d, 'case.json', json(cases[g.analysis.caseId]));
    save(d, 'design.json', json(g.design));
    writeAblation(cases[g.analysis.caseId], g.analysis, d, 'es');
  }
  console.log(
    'Caseflip ' +
      version +
      ' · ' +
      s.totals.answers +
      ' recorded answers · ' +
      s.comparisons.length +
      ' comparisons · ' +
      Object.values(groups).reduce((n, g) => n + g.analysis.contrasts.length, 0) +
      ' component contrasts'
  );
  console.log('Report → ' + plain(dir) + '/index.html');
  return dir;
}
