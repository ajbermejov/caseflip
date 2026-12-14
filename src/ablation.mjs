// Compare adjacent observed sets of components. A bundled change is never
// assigned to one of its members, and noise belongs to a specific control.
import { typography, licenses, mark } from './report/type.mjs';
import { digest, fingerprint } from './repeat.mjs';
import { check, record, validateCase, validateTrace } from './schema.mjs';
import { decode } from './format.mjs';
import { replay, overall, PASS, FAIL } from './engine.mjs';
import { study } from './study.mjs';
import { dimensionStates } from './dimensions.mjs';
import { json, save, plain } from './reports.mjs';

const dimensions = ['accuracy', 'evidence', 'compliance'];
const measures = ['overall', ...dimensions];
const id = (x) => typeof x === 'string' && /^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(x);
const text = (x) => typeof x === 'string' && Boolean(x.trim()) && plain(x) === x;
const objectOf = (items, fn) => Object.fromEntries(items.map((k) => [k, fn(k)]));
const keys = (parts) => JSON.stringify([...parts].sort());
const sum = (rows, get) => rows.reduce((a, b) => a + get(b), 0);

function shape(data, names, kind) {
  check(
    record(data) && Object.keys(data).every((k) => names.includes(k)),
    'Unexpected ' + kind + ' data'
  );
}

function validateDesign(test, design) {
  validateCase(test);
  shape(design, ['caseId', 'caseHash', 'synthetic', 'conditions'], 'design');
  check(
    design.caseId === test.id && design.caseHash === fingerprint(test),
    'Case ID or fingerprint mismatch'
  );
  check(typeof design.synthetic === 'boolean', 'Mark the design as synthetic or recorded');
  const list = design.conditions;
  check(Array.isArray(list) && list.length >= 2, 'Supply at least two conditions');
  const { model, configuration, rounds } = list[0] ?? {};
  check(text(model) && text(configuration), 'Supply a model and configuration ID');
  check(Array.isArray(rounds) && rounds.length > 0 && rounds.length <= 100, 'Expected 1–100 rounds');
  const variants = Object.keys(test.variants);
  const names = new Set(),
    bySet = new Map();
  const slots = new Map();
  for (const c of list) {
    shape(c, ['id', 'components', 'model', 'configuration', 'rounds', 'repeat'], 'condition');
    check(id(c.id) && !names.has(c.id), 'Invalid or duplicate condition ID');
    check(c.model === model && c.configuration === configuration, 'Model or configuration mismatch');
    check(
      Array.isArray(c.components) &&
        c.components.every(id) &&
        new Set(c.components).size === c.components.length,
      'Invalid or repeated component'
    );
    const key = keys(c.components);
    check(!bySet.has(key), 'Duplicate component set. Use repeat for a second control run.');
    names.add(c.id);
    // Seeds may be shared between variants. A second draw of the same
    // variant must be independent of that condition's previous rounds.
    const seen = new Map(variants.map((v) => [v, new Set()]));
    function ordered(rows, isRepeat) {
      check(Array.isArray(rows) && rows.length === rounds.length, 'Incomplete rounds');
      const pairs = new Map();
      for (const row of rows) {
        shape(row, ['id', 'seeds', 'answers', 'traces'], 'round');
        check(
          Number.isSafeInteger(row.id) && row.id >= 1 && row.id <= rounds.length && !pairs.has(row.id),
          'Invalid or duplicate round'
        );
        for (const bag of [row.answers, row.seeds]) {
          check(
            record(bag) &&
              Object.keys(bag).length === variants.length &&
              variants.every((v) => Object.hasOwn(bag, v)),
            'Incomplete answer or seed bundle'
          );
        }
        if (Object.hasOwn(row, 'traces')) {
          shape(row.traces, variants, 'traces');
          for (const [v, trace] of Object.entries(row.traces)) validateTrace(trace, test, v);
        }
        for (const v of variants) {
          const seed = row.seeds[v];
          check(
            Number.isSafeInteger(seed) && seed >= 0 && !seen.get(v).has(seed),
            'Missing or reused seed'
          );
          seen.get(v).add(seed);
          const slot = v + '/' + row.id;
          if (!isRepeat) {
            if (!slots.has(slot)) slots.set(slot, seed);
            check(slots.get(slot) === seed, 'Unpaired seeds for ' + slot);
          }
        }
        pairs.set(row.id, row);
      }
      return Array.from({ length: rows.length }, (_, i) => pairs.get(i + 1));
    }
    bySet.set(key, {
      id: c.id,
      components: [...c.components].sort(),
      rounds: ordered(c.rounds, false),
      repeat: Object.hasOwn(c, 'repeat') ? ordered(c.repeat, true) : null
    });
  }
  return { model, configuration, bySet };
}

function controlled(test, left, right, synthetic) {
  const rounds = left.rounds.map((row, i) => {
    const trio = { base: row, repeat: left.repeat[i], skill: right.rounds[i] };
    return {
      ...objectOf(Object.keys(trio), (a) => trio[a].answers),
      traces: objectOf(Object.keys(trio), (a) => trio[a].traces ?? {})
    };
  });
  const result = study(test, { caseId: test.id, synthetic, rounds });
  const summary = ({ total, eligible, correct, gains, losses }) => ({
    total,
    eligible,
    correct,
    gains,
    losses,
    delta: gains - losses
  });
  // Keep the paired observations, not the underlying raw answers.
  const compact = (r) => ({
    ...summary(r),
    decision: r.decision,
    unit: r.unit ?? 'field',
    rounds: r.rounds.map(({ round, fields, control, ...stats }) => ({
      round,
      ...summary(stats),
      control,
      fields
    }))
  });
  return {
    decision: result.decision,
    overall: compact(result),
    dimensions: objectOf(dimensions, (k) => compact(result.dimensions[k]))
  };
}

function readPairArm(test, row) {
  const variants = Object.keys(test.variants);
  const responses = objectOf(variants, (v) => decode(row.answers[v], { strict: true }));
  const reports = replay(
    test,
    objectOf(variants, (v) => responses[v].answer),
    row.traces,
    objectOf(variants, (v) => responses[v].format)
  );
  return reports.map((report) => {
    const v = report.variant;
    const verified = objectOf(Object.keys(test.variants[v].expect), (field) =>
      overall(
        report.checks.filter((c) =>
          [field + '.value', field + '.citation', field + '.support'].includes(c.id)
        )
      )
    );
    return {
      variant: v,
      blocked: report.checks.some((c) => c.agent === 'Boundary' && c.status === FAIL),
      overall: verified,
      ...dimensionStates(report, test)
    };
  });
}

// Keep two-arm observations separate. A missing repeat is neither a zero
// variation estimate nor a reason to synthesize a third response.
function descriptive(test, left, right) {
  const rounds = left.rounds.map((r, i) => ({
    base: readPairArm(test, r),
    skill: readPairArm(test, right.rounds[i])
  }));
  function measure(name) {
    const paired = rounds.map(({ base, skill }, i) => {
      const fields = base.flatMap((b, j) =>
        Object.keys(b[name]).map((key) => {
          const status = { base: b[name][key], skill: skill[j][name][key] };
          const eligible = Object.values(status).every((s) => s === PASS || s === FAIL);
          const delta = eligible ? Number(status.skill === PASS) - Number(status.base === PASS) : null;
          return {
            variant: b.variant,
            key: name === 'compliance' ? null : key,
            status,
            eligible,
            delta,
            control: null
          };
        })
      );
      const matched = fields.filter((f) => f.eligible);
      const correct = objectOf(
        ['base', 'skill'],
        (a) => matched.filter((f) => f.status[a] === PASS).length
      );
      return {
        round: i + 1,
        total: fields.length,
        eligible: matched.length,
        fields,
        correct: { ...correct, repeat: null },
        gains: matched.filter((f) => f.delta === 1).length,
        losses: matched.filter((f) => f.delta === -1).length,
        delta: correct.skill - correct.base,
        control: null
      };
    });
    const blocked = name === 'overall' && rounds.some((r) => r.skill.some((cell) => cell.blocked));
    return {
      unit: name === 'compliance' ? 'answer' : 'field',
      ...objectOf(['total', 'eligible', 'gains', 'losses', 'delta'], (k) => sum(paired, (r) => r[k])),
      correct: { ...objectOf(['base', 'skill'], (a) => sum(paired, (r) => r.correct[a])), repeat: null },
      decision: {
        verdict: blocked ? 'blocked' : 'descriptive',
        noise: null,
        unmet: blocked ? ['repeat', 'permissions'] : ['repeat']
      },
      rounds: paired
    };
  }
  const combined = measure('overall');
  return { decision: combined.decision, overall: combined, dimensions: objectOf(dimensions, measure) };
}

export function ablate(test, design) {
  const { model, configuration, bySet } = validateDesign(test, design);
  const contrasts = [],
    unisolated = [];
  for (const right of bySet.values()) {
    for (const component of right.components) {
      const context = right.components.filter((k) => k !== component);
      const left = bySet.get(keys(context));
      if (!left) {
        unisolated.push({ condition: right.id, component, needs: context });
        continue;
      }
      const result = left.repeat
        ? controlled(test, left, right, design.synthetic)
        : descriptive(test, left, right);
      contrasts.push({
        from: left.id,
        to: right.id,
        component,
        context,
        controlled: !!left.repeat,
        ...result
      });
    }
  }
  const conditions = Array.from(bySet.values(), (c) => ({
    id: c.id,
    components: c.components,
    hasRepeat: !!c.repeat
  }));
  return {
    caseId: test.id,
    caseHash: design.caseHash,
    designHash: fingerprint(design),
    synthetic: design.synthetic,
    model,
    configuration,
    rounds: design.conditions[0].rounds.length,
    conditions,
    contrasts,
    unisolated
  };
}

function report(result, locale, overview) {
  const t = (en, es) => (locale === 'es' ? es : en);
  const esc = (x) => plain(x).replace(/[&<>]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const md = (x) => plain(x).replace(/[&<>\\|*_\x60~[\]()!]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const verdict = {
    descriptive: t('Observed only', 'Solo descriptivo'),
    improvement: t('Improvement', 'Mejora'),
    regression: t('Regression', 'Retroceso'),
    mixed: t('Mixed', 'Mixto'),
    insufficient: t('Insufficient evidence', 'Evidencia insuficiente'),
    inconclusive: t('Inconclusive', 'Sin conclusión'),
    recommend: t('Recommend', 'Recomendar'),
    deterioration: t('Deterioration', 'Deterioro'),
    blocked: t('Blocked', 'Bloqueado')
  };
  const names = {
    overall: t('Verified fields', 'Campos verificados'),
    accuracy: t('Exact values', 'Valores exactos'),
    evidence: t('Source sets', 'Conjuntos de citas'),
    compliance: t('Compliant answers', 'Respuestas conformes')
  };
  const titles = t(
    ['Measure', 'Matched', 'Before', 'Repeat', 'After', 'Gains', 'Losses', 'Net', 'Noise', 'Signal'],
    ['Medida', 'Pares', 'Antes', 'Réplica', 'Después', 'Ganados', 'Perdidos', 'Saldo', 'Ruido', 'Señal']
  );
  const heading = t('Component comparisons', 'Comparación de componentes');
  const note = t(
    'Only one declared component changes in each pair. The first three measures count fields. Compliance counts answers. Without an independent repeat of the exact control, variation is unknown. A local change does not establish an effect in other contexts.',
    'En cada par cambia un único componente declarado. Las tres primeras medidas cuentan campos. El cumplimiento cuenta respuestas. Sin una réplica independiente del control exacto se desconoce la variación. El cambio observado se limita a ese contexto.'
  );
  const context = [
    result.caseId,
    result.model,
    result.configuration,
    result.synthetic ? t('Synthetic', 'Sintético') : t('Saved responses', 'Respuestas guardadas'),
    result.rounds + ' ' + (result.rounds === 1 ? t('round', 'ronda') : t('rounds', 'rondas'))
  ].join(' · ');
  const lines = ['# Caseflip · ' + heading, '', md(context), '', note, ''];
  const sections = [];
  const signed = (n) => (n > 0 ? '+' + n : String(n).replace('-', '−'));
  for (const c of result.contrasts) {
    const title = t('Adding ', 'Al añadir ') + c.component + ' (' + c.from + ' → ' + c.to + ')';
    const repeat = c.controlled
      ? t('With control repeat', 'Con réplica del control')
      : t('No control repeat', 'Sin réplica del control');
    const shared = c.context.length
      ? t('Shared components', 'Componentes comunes') + ' · ' + c.context.join(' + ')
      : t('Starting from baseline', 'Desde la base');
    const desc = repeat + '. ' + shared + '.';
    const rows = measures.map((k) => {
      const r = k === 'overall' ? c.overall : c.dimensions[k];
      const observed = (n) => (r.eligible ? n : '—');
      return [
        names[k],
        r.eligible + t(' of ', ' de ') + r.total,
        observed(r.correct.base),
        observed(r.correct.repeat ?? '—'),
        observed(r.correct.skill),
        observed(r.gains),
        observed(r.losses),
        observed(signed(r.delta)),
        observed(r.decision.noise ?? '—'),
        verdict[r.decision.verdict] ?? r.decision.verdict
      ];
    });
    const roundLabel = t('Net change by round', 'Saldo por ronda');
    const series = measures.map((k) => {
      const metric = k === 'overall' ? c.overall : c.dimensions[k];
      return (
        names[k] + ' · ' + metric.rounds.map((r) => (r.eligible ? signed(r.delta) : '—')).join(', ')
      );
    });
    lines.push(
      '## ' + md(title),
      '',
      md(desc),
      '',
      '| ' + titles.join(' | ') + ' |',
      '|' + titles.map(() => '---').join('|') + '|',
      ...rows.map((row) => '| ' + row.map(md).join(' | ') + ' |'),
      '',
      '### ' + roundLabel,
      '',
      ...series.map((s) => '- ' + s),
      ''
    );
    sections.push(`<section><h2>${esc(title)}</h2><p>${esc(desc)}</p>
    <div role="region" aria-label="${heading}" tabindex="0"><table><thead><tr>${titles.map((k) => '<th scope="col">' + k + '</th>').join('')}</tr></thead>
    <tbody>${rows.map(([name, ...rest]) => `<tr><th scope="row">${name}</th>${rest.map((v, i) => '<td data-label="' + titles[i + 1] + '">' + esc(v) + '</td>').join('')}</tr>`).join('')}</tbody></table></div>
    <details><summary>${roundLabel}</summary>${series.map((s) => '<p>' + esc(s) + '</p>').join('')}</details></section>`);
  }
  if (result.unisolated.length) {
    const missing = t('Missing comparisons', 'Comparaciones pendientes');
    const descriptions = result.unisolated.map((x) =>
      t(
        `To isolate ${x.component} in ${x.condition}, add a control with ${x.needs.join(' + ') || 'no components'}.`,
        `Para aislar ${x.component} en ${x.condition}, añade un control ${x.needs.length ? 'con ' + x.needs.join(' + ') : 'sin componentes'}.`
      )
    );
    lines.push('## ' + missing, '', ...descriptions.map((d) => '- ' + md(d)), '');
    sections.push(
      `<section><h2>${missing}</h2><ul>${descriptions.map((d) => '<li>' + esc(d) + '</li>').join('')}</ul></section>`
    );
  }
  const css =
    typography +
    `body{margin:0 auto;padding:36px 5%;max-width:1120px;background:var(--canvas);color:var(--text);font:16px/1.5 var(--sans);overflow-wrap:anywhere}
header{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between;border-bottom:1px solid var(--rule);padding-bottom:14px;color:var(--mint);font:var(--brand);letter-spacing:-.05em}
header span{display:flex;align-items:center;gap:9px;color:var(--text)}
header nav{display:flex;flex-wrap:wrap;gap:12px}header nav{letter-spacing:0;font:var(--label)}header a{font:600 15px var(--sans);letter-spacing:0;text-decoration:none;padding:6px}header a:hover{text-decoration:underline}
h1{font:var(--title);letter-spacing:-.034em;margin:28px 0 15px}
small,td{font:14px/1.5 var(--mono)}small{color:var(--coral)}
section{padding:24px 0;border-top:1px solid var(--rule);margin-top:24px}
h2{font:800 28px/1.1 var(--display);text-transform:uppercase;margin:0}p{margin:8px 0 20px;max-width:85ch}
div{overflow:auto}table{width:100%;border-collapse:collapse;white-space:nowrap}th,td{text-align:right;padding:10px 9px;border-bottom:1px solid var(--rule)}
th:first-child{text-align:left;padding-left:0}thead{background:var(--panel)}thead th:first-child{padding-left:12px}
td:last-child{font:500 15px var(--sans);letter-spacing:0;color:var(--mint)}summary{cursor:pointer;color:var(--mint);margin-top:15px}details p{margin:4px 0}
a{color:var(--mint);padding-right:24px}footer{margin-top:24px;border-top:1px solid var(--rule);padding:18px 0}
@media(max-width:1060px){th,td{padding:9px 5px}}
@media(max-width:980px){thead{position:absolute;clip-path:inset(100%);height:1px;width:1px;overflow:hidden}
table,tbody{display:block;white-space:normal}tr{display:grid;grid-template-columns:repeat(4,1fr);margin:0 0 16px}
th,td:last-child{grid-column:1/-1;background:var(--panel)}th:first-child{padding:7px}
td{text-align:left;padding:6px}td:before{content:attr(data-label);display:block;font:14px var(--sans);color:var(--secondary)}td:last-child:before{display:inline;margin-right:10px}}
@media(max-width:445px){tr{grid-template-columns:repeat(2,minmax(0,1fr))}header{font-size:29px}h2{font-size:20px}}`;
  const hash = Buffer.from(digest(css), 'hex').toString('base64');
  const alternate = t('es', 'en');
  const back = overview
    ? '<a href="../index.html?lang=' + locale + '">← ' + t('Lab', 'Laboratorio') + '</a>'
    : '';
  const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'sha256-${hash}'; base-uri 'none'; form-action 'none'">
  <meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="${mark}"><title>Caseflip · ${heading}</title><style>${css}</style></head>
  <body><header><span><img src="${mark}" width="31" height="30" alt="">Caseflip</span><nav>${back} <a lang="${alternate}" href="index.${alternate}.html">${t('Español', 'English')}</a></nav></header><main><h1>${heading}</h1><small>${esc(context)}</small><p>${note}</p>${sections.join('')}</main>
  <footer><a href="ablation.json">${t('Data', 'Datos')} (.json)</a><a href="ablation.${locale}.md">${t('Report', 'Informe')} (.md)</a></footer><template id="font-licenses">${licenses}</template></body></html>`;
  return { html, markdown: lines.join('\n') };
}

export function writeAblation(test, result, dir, locale = 'en', overview = false) {
  check(
    result.caseHash === fingerprint(test) && result.caseId === test.id,
    'Report must match the case'
  );
  check(['es', 'en'].includes(locale), 'Use en or es');
  save(dir, 'ablation.json', json(result));
  for (const lang of ['en', 'es']) {
    const files = report(result, lang, overview);
    save(dir, 'ablation.' + lang + '.md', files.markdown);
    save(dir, 'index.' + lang + '.html', files.html);
    if (lang === locale) {
      save(dir, 'ablation.md', files.markdown);
      save(dir, 'index.html', files.html);
    }
  }
}
