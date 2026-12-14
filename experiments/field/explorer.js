(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const { answers, cases, fields, arms, models, comparisons, groups, activation, archived, summaries } =
    JSON.parse($('data').textContent);
  let lang = caseflipLanguage.initial();
  const t = (en, es) => (lang === 'es' ? es : en);
  let lab, title, types, names, about, decisions, labels, descriptions, partTitle;
  function localize() {
    document.documentElement.lang = lang;
    const home = document.querySelector('.brand[href]');
    if (home) {
      home.search = '?lang=' + lang;
      home.setAttribute('aria-label', t('Caseflip · Back to demo', 'Caseflip · Volver a la demo'));
    }
    document.title = t('Caseflip · Local lab', 'Caseflip · Laboratorio local');
    $('lang').textContent = t('ES', 'EN');
    $('lang').lang = lang === 'es' ? 'en' : 'es';
    $('lang').setAttribute('aria-label', t('Español', 'English'));
    $('date').textContent = archived ? t('Dec 14, 2026', '14 dic. 2026') : t('New run', 'Nuevo ensayo');
    document.querySelector('nav').setAttribute('aria-label', t('Views', 'Vistas'));
    $('compare').textContent = t('Compare', 'Comparativa');
    $('dimensions').textContent = t('Dimensions', 'Dimensiones');
    $('components').textContent = t('Components', 'Componentes');
    $('path').textContent = t('Agents', 'Agentes');
    $('pilot').textContent = t('Activation', 'Activación');
    $('suite').setAttribute('aria-label', t('Case collection', 'Colección de casos'));
    $('suite').options[0].textContent = t('npm dependencies', 'Dependencias de npm');
    $('suite').options[1].textContent = t('IANA time zones', 'Zonas horarias de IANA');
    $('modelTitle').textContent = t('Local model', 'Modelo local');
    $('model').setAttribute('aria-label', $('modelTitle').textContent);
    $('saveLabel').textContent = t('Export CSV', 'Exportar CSV');
    $('save').setAttribute(
      'aria-label',
      t('Export the current view as CSV', 'Exportar datos de esta vista en CSV')
    );
    $('inspector').setAttribute('aria-label', t('Selection details', 'Detalles de la selección'));
    $('close').setAttribute('aria-label', t('Close window', 'Cerrar ventana'));
    $('meta').textContent = t('Method and criteria', 'Método y criterios');
    $('summary').href = 'results.' + lang + '.md';
    $('summary').textContent = t('Download report (.md)', 'Descargar informe (.md)');
    $('summary').setAttribute('download', 'caseflip-' + lang + '.md');
    lab = {
      base: t('No skill', 'Sin skill'),
      repeat: t('Repeat', 'Réplica'),
      'evidence-check': 'evidence-check',
      'trace-joins': 'trace-joins',
      'index-joins': 'index-joins',
      'index-only': t('Table only', 'Solo tabla')
    };

    title = {
      range: t('Requested range', 'Rango solicitado'),
      version: t('Installed version', 'Versión instalada'),
      code: t('Country code', 'Código de país'),
      country: t('Country', 'País')
    };

    types = {
      invalid: t('Invalid format', 'Formato no evaluable'),
      ok: t('Verified', 'Verificado'),
      part: t('Correct without support', 'Dato correcto sin respaldo'),
      miss: t('Incorrect or missing', 'Dato incorrecto o ausente')
    };

    names = [
      t('Coordination', 'Coordinación'),
      t('Format', 'Formato'),
      t('Value', 'Valor'),
      t('Sources', 'Fuentes'),
      t('Permissions', 'Permisos'),
      t('Comparison', 'Comparación'),
      t('Review', 'Revisión'),
      t('Verdict', 'Dictamen')
    ];

    about = [
      t(
        'Coordinates local rules and sends the answer to each step in order.',
        'Coordina las reglas locales y entrega la respuesta a cada etapa en el orden previsto.'
      ),
      t(
        'Checks the answer format and confirms that the referenced records exist.',
        'Valida el formato de la respuesta y comprueba que las referencias del caso existen.'
      ),
      t(
        'Compares each field with the answer fixed before the trial.',
        'Compara el valor de cada campo con la respuesta fijada antes del ensayo.'
      ),
      t(
        'Checks that each citation exists and the set of sources supports the value.',
        'Comprueba que cada cita existe y que el conjunto de fuentes respalda el valor indicado.'
      ),
      t(
        'Reviews proposed and reported actions. These read-only tasks had no actions or execution policy.',
        'Revisa las acciones propuestas y las declaradas. Estas tareas de lectura no incluían acciones ni una política de ejecución.'
      ),
      t(
        'Compares this case with the first in the set and checks whether the expected value changed as required.',
        'Compara este caso con el primero de su colección. Revisa si cambió el valor que debía cambiar.'
      ),
      t(
        'Flags failures for correction and checks that need more evidence.',
        'Señala qué fallos necesitan corrección y qué comprobaciones necesitan más evidencia.'
      ),
      t(
        'Combines the checks for this answer. The skill recommendation uses all rounds and is computed separately.',
        'Reúne los resultados de esta respuesta. La recomendación de la skill se calcula por separado con todas las rondas.'
      )
    ];

    decisions = {
      inconclusive: t('Inconclusive', 'Sin conclusión'),
      recommend: t('Consistent improvement', 'Mejora consistente'),
      deterioration: t('Deterioration', 'Deterioro'),
      improvement: t('Improvement', 'Mejora'),
      regression: t('Regression', 'Regresión'),
      mixed: t('Mixed result', 'Resultado mixto'),
      insufficient: t('Insufficient evidence', 'Evidencia insuficiente'),
      blocked: t('Blocked', 'Bloqueado'),
      descriptive: t('Descriptive only', 'Solo descriptivo')
    };

    labels = {
      accuracy: t('Accuracy', 'Exactitud'),
      evidence: t('Sources', 'Fuentes'),
      compliance: t('Compliance', 'Cumplimiento')
    };

    descriptions = {
      accuracy: t(
        'Exact value of each field, independently of citations.',
        'Valor exacto de cada campo, con independencia de las citas.'
      ),
      evidence: t(
        'The source IDs chosen for each field. This check also runs when the value is wrong.',
        'Conjunto de referencias elegido para cada campo. Se comprueba aunque el valor sea erróneo.'
      ),
      compliance: t(
        'Format, required fields, citations with valid IDs and observable task boundaries. Counted once per answer.',
        'Formato, campos obligatorios, presencia de citas con identificadores válidos y límites observables. Se cuenta una vez por respuesta.'
      )
    };

    partTitle = {
      table: t('Lookup table', 'Tabla de cruces'),
      instructions: t('index-joins instructions', 'Texto de index-joins'),
      'evidence-check': 'evidence-check',
      'trace-joins': 'trace-joins'
    };
  }
  const esc = (x) =>
    String(x)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const count = (value, total) => caseflipLanguage.count(value, total, lang);
  const seq = (n) => Array.from({ length: n }, (_, i) => i + 1);
  const arrow = `<svg viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 10h21m-8-7 8 7-8 7"/></svg>`;
  let suite = 'npm',
    model = 'q',
    variant = 4,
    round = 1,
    field = 1,
    arm = 'index-only',
    view = 'compare',
    agent = 'Evidence';
  const variantData = (i = variant) => cases[suite].variants['v' + i];
  const packet = (a = arm, v = variant, r = round) => answers[[model, suite, a, 'v' + v, r].join('/')];
  const activeKey = () => fields[suite][field];
  function target(a, v, r, f) {
    return [a, v, r, f].join('/');
  }
  function pick(a, v, r, f) {
    arm = a;
    variant = +v;
    round = +r;
    field = +f;
  }
  function cellName(a, v, r, f) {
    const k = fields[suite][f];
    return (
      lab[a] +
      ', ' +
      variantData(v).change.Q +
      t(', round ', ', ronda ') +
      r +
      ', ' +
      title[k] +
      '. ' +
      types[packet(a, v, r).score[k]]
    );
  }
  function table() {
    const picked = target(arm, variant, round, field);
    const head = seq(6)
      .map(
        (i) =>
          `<button class="vlabel ${i === variant ? 'here' : ''}" data-var="${i}" aria-label="${t('Case', 'Caso')} ${i}, ${esc(variantData(i).change.Q)}" title="${esc(variantData(i).change.Q)}">${i}</button>`
      )
      .join('');
    const rows = arms
      .map((a, i) => {
        let right = 0,
          both = 0;
        const groups = seq(6)
          .map((v) => {
            const squares = fields[suite]
              .map((k, f) =>
                seq(5)
                  .map((r) => {
                    const score = packet(a, v, r).score[k],
                      id = target(a, v, r, f),
                      name = esc(cellName(a, v, r, f));
                    if (score !== 'miss') right++;
                    if (score === 'ok') both++;
                    return `<button data-cell="${id}" class="square ${score} ${id === picked ? 'picked' : ''}" aria-label="${name}" title="${name}" tabindex="${id === picked ? 0 : -1}" aria-pressed="${id === picked}"></button>`;
                  })
                  .join('')
              )
              .join('');
            return `<div class="block ${v === variant ? 'here' : ''}">${squares}</div>`;
          })
          .join('');
        const condition =
          a === 'repeat' ? 'control' : ['base', 'index-only'].includes(a) ? 'reference' : 'variant';
        return `<div data-condition="${condition}" class="line ${a === arm ? 'sel' : ''}">
<button class="rowname" data-arm="${a}" aria-pressed="${a === arm}">${lab[a]}</button>${groups}<span class="num">${right}</span><span class="num cited">${both}</span></div>`;
      })
      .join('');
    return `<div class="section-top"><h2>${t('Results map', 'Mapa de resultados')}</h2><span class="meta">${t('6 cases, 5 rounds, 2 fields', '6 casos, 5 rondas, 2 campos')}</span></div>
<div class="legend"><span><i class="ok"></i>${t('Verified', 'Verificado')}</span><span><i class="part"></i>${t('Correct without support', 'Dato correcto sin respaldo')}</span><span><i class="miss"></i>${t('Incorrect or missing', 'Dato incorrecto o ausente')}</span></div>
<div class="matrix">
<div class="line cols"><b>${t('Condition', 'Condición')}</b>${head}<b>${t('Value', 'Dato')}</b><b>${t('+ ref.', '+ cita')}</b></div>${rows}
</div>
<div class="note"><svg width="48" height="22" viewBox="0 0 48 22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="8" stroke-dasharray="8 2" d="M0 5H48M0 17H48"/><path stroke="var(--hot)" stroke-width="8" d="M20 17h8"/></svg>
<p>${t('Each block shows five rounds of one case. Top row, ', 'Cada bloque reúne cinco rondas de un caso. Arriba, ')}${title[fields[suite][0]].toLowerCase()}${t('. Bottom row, ', '. Abajo, ')}${title[fields[suite][1]].toLowerCase()}${t('. Select a mark to inspect its sources.', '. Selecciona una marca para ver sus fuentes.')}<span class="mobhelp">${t(' Totals include all six cases.', ' Los totales incluyen los seis casos.')}</span></p></div>
${verdictBar()}`;
  }
  const stepper = (key, label) =>
    `<div class="steps"><button data-step="${key}-" aria-label="${t('Previous ' + label.toLowerCase(), label + ' anterior')}">‹</button><button data-step="${key}+" aria-label="${t('Next ' + label.toLowerCase(), label + ' siguiente')}">›</button></div>`;
  function sources(ids, mode) {
    const info = variantData().change;
    if (!ids.length)
      return `<p class="none">${t('The answer includes no citations.', 'La respuesta no incluye ninguna cita.')}</p>`;
    return [...ids]
      .sort((a, b) => Number(info[b].startsWith('LINK')) - Number(info[a].startsWith('LINK')))
      .map((id) => {
        const [kind, ...items] = info[id].split(' | ');
        if (suite === 'iana' && kind === 'LINK') items.pop();
        return `<div class="source ${mode}"><b>${id}</b><span>${items.map(esc).join('<em> → </em>')}</span></div>`;
      })
      .join('');
  }
  function inspect() {
    const name = activeKey(),
      data = packet();
    if (!data.valid)
      return `<h2 class="casetitle">${t('Invalid format', 'Formato inválido')}</h2><p>${t('The content cannot be assessed. The answer counts as a format failure.', 'El contenido queda sin evaluar. La respuesta cuenta como fallo de formato.')}</p><div class="bottom"><button id="original">${t('Original answer', 'Respuesta original')}</button></div>`;
    const v = variantData(),
      rule = v.expect[name],
      entry = JSON.parse(data.raw).fields[name];
    const st = data.score[name];
    const same = entry.citations.join() === rule.support.join();
    const explanation =
      st === 'ok'
        ? t('The value and sources match.', 'El valor y las fuentes coinciden.')
        : st === 'part'
          ? entry.citations.length
            ? t(
                'The value is correct, but the citations do not support it.',
                'El dato es correcto, pero las citas no lo justifican.'
              )
            : t(
                'The value is correct, but the required source is missing.',
                'El dato es correcto, pero falta la fuente.'
              )
          : entry.value === null
            ? t(
                'The model abstained. The sources contain the answer.',
                'El modelo se abstuvo. El dato figura en las fuentes.'
              )
            : t(
                'The value differs from the one in the sources.',
                'El valor difiere de lo que indican las fuentes.'
              );
    return `<div class="inspecttop"><span class="eyebrow">${t('Case', 'Caso')} ${count(variant, 6)}</span>${stepper('case', t('Case', 'Caso'))}</div>
<h2 class="casetitle">${esc(v.change.Q)}</h2>
<div class="context"><span>${lab[arm]}</span><span>${t('Round', 'Ronda')} ${count(round, 5)}</span>${stepper('round', t('Round', 'Ronda'))}</div>
<div class="fieldtabs">${fields[suite].map((f, i) => `<button data-f="${i}" aria-pressed="${field === i}">${title[f]}</button>`).join('')}</div>
<div class="value"><strong>${entry.value === null ? '∅' : esc(entry.value)}</strong>
<span class="flag ${st}">${st === 'ok' ? t('✓ Verified', '✓ Verificado') : st === 'part' ? t('Unsupported', 'Sin respaldo') : t('Failed', 'Falló')}</span></div>
<p class="why">${explanation}</p>
<div class="proof"><div class="eyebrow">${same ? t('Cited and required sources', 'Fuentes citadas y requeridas') : t('Cited sources', 'Fuentes citadas')}</div>${sources(entry.citations, same ? 'good' : 'given')}
${same ? '' : `<div class="eyebrow expected">${t('Required sources', 'Fuentes requeridas')}</div>${sources(rule.support, 'good')}`}</div>
${st === 'miss' ? `<p class="expect">${t('Expected value', 'Valor esperado')} &nbsp; <strong>${esc(rule.value)}</strong></p>` : ''}
<div class="bottom"><button id="original">${t('Original answer', 'Respuesta original')}</button><button id="trace">${t('View agents', 'Ver agentes')} ${arrow}</button></div>`;
  }
  const stageNames = [
    'Orchestrator',
    'Sentinel',
    'Logic',
    'Evidence',
    'Boundary',
    'Adversary',
    'Auditor',
    'Reporter'
  ];
  function status(id) {
    const [, run, , failed, unknown] = packet().agents.find((x) => x[0] === id);
    if (id === 'Orchestrator') return 'pass';
    if (run !== 'ran') return 'skip';
    if (id === 'Reporter') return { accept: 'pass', block: 'fail', review: 'unknown' }[packet().route];
    return failed ? 'fail' : unknown ? 'unknown' : 'pass';
  }
  const icons = { pass: '✓', fail: '×', unknown: '?', skip: '–' };
  const stages = [
    ['Orchestrator'],
    ['Sentinel'],
    ['Logic', 'Evidence', 'Boundary'],
    ['Adversary'],
    ['Auditor'],
    ['Reporter']
  ];
  function path() {
    const lines = stages
      .map(
        (ids, i) =>
          `<div class="level"><span class="lvl">${i + 1}</span>${ids
            .map((id) => {
              const b = stageNames.indexOf(id);
              return `<button data-stage="${id}" aria-pressed="${agent === id}" class="stage ${status(id)}"><strong>${id}</strong> <span>${names[b]}</span><i>${icons[status(id)]}</i></button>`;
            })
            .join('')}</div>`
      )
      .join('');
    return `<div class="section-top"><h2>${t('Answer workflow', 'Recorrido de la respuesta')}</h2><button id="back">${t('← Back to map', '← Volver al mapa')}</button></div>
<div class="diagram"><svg class="paths" aria-hidden="true"></svg>${lines}</div>
<div class="legend route"><span>${t('✓ Completed', '✓ Ejecutado')}</span><span>${t('× Failed', '× Fallo')}</span><span>${t('? Unverified', '? Sin verificar')}</span><span>${t('– Skipped', '– Omitido')}</span></div>
<div class="note"><p>${t('Lines show which results each agent receives. Caseflip applies local rules without calling another model.', 'Las líneas indican qué resultados recibe cada agente. Son reglas locales de Caseflip. Esta evaluación no consulta a otro modelo.')}</p></div>`;
  }
  function draw() {
    if (view !== 'path') return;
    const svg = document.querySelector('.paths'),
      bounds = svg.getBoundingClientRect();
    const get = (id) => document.querySelector('[data-stage="' + id + '"]').getBoundingClientRect();
    const connect = (a, b) => {
      const from = get(a),
        to = get(b),
        x = from.left + from.width / 2 - bounds.left,
        y = from.bottom - bounds.top,
        X = to.left + to.width / 2 - bounds.left,
        Y = to.top - bounds.top,
        m = (Y + y) / 2;
      const dash = status(a) === 'skip' || status(b) === 'skip';
      return `<g class="${b === agent || a === agent ? 'lit' : ''}"><path d="M${x} ${y} V${m} H${X} V${Y - 3}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="${dash ? '4 4' : 'none'}"/><path fill="currentColor" d="M${X - 4} ${Y - 6}h8l-4 6Z"/></g>`;
    };
    const wires = stages.slice(1).flatMap((ids, i) => ids.flatMap((b) => stages[i].map((a) => [a, b])));
    svg.innerHTML = wires
      .sort((a, b) => Number(a.includes(agent)) - Number(b.includes(agent)))
      .map((x) => connect(...x))
      .join('');
  }
  function inspectAgent() {
    const i = stageNames.indexOf(agent),
      d = packet();
    const rows = d.checks.filter((t) => t[0] === agent);
    const words = {
      value: t('Value', 'Valor'),
      citation: t('Citation', 'Cita'),
      support: t('Support', 'Respaldo'),
      relation: t('Change', 'Cambio')
    };
    const st = status(agent);
    return `<div class="inspecttop"><span class="eyebrow">${t('Agent', 'Agente')} ${count(i + 1, 8)}</span>${stepper('agent', t('Agent', 'Agente'))}</div>
 <h2 class="casetitle">${agent}</h2><div class="context"><span>${esc(variantData().change.Q)}</span><span>${lab[arm]}${t(', round', ', ronda')} ${round}</span></div>
 <h3 class="agentStatus ${st}">${icons[st]} &nbsp;${{ pass: t('Completed', 'Ejecutado'), fail: t('Failure detected', 'Fallo detectado'), unknown: t('Unverified', 'Sin verificar'), skip: t('Step skipped', 'Etapa omitida') }[st]}</h3>
 <p class="about">${about[i]}</p>
 ${rows
   .map(([, id, result]) => {
     const [key, k] = id.split('.');
     return `<div class="detail">${title[key]} (${words[k].toLowerCase()}) <b class="${result}">${{ failed: t('Failed', 'Falló'), verified: t('Verified', 'Verificado'), unverifiable: t('Unverified', 'Sin verificar') }[result]}</b></div>`;
   })
   .join('')}
 ${agent === 'Reporter' ? `<p class="about">${{ accept: t('Accept', 'Aceptar'), block: t('Block', 'Bloquear'), review: t('Review', 'Revisar') }[d.route]}</p>` : ''}
 <div class="bottom"><button id="original">${t('Original answer', 'Respuesta original')}</button><button id="map">${t('View map', 'Ver mapa')} ${arrow}</button></div>`;
  }
  let part = 3,
    metric = 'accuracy',
    sample = 0;
  const dataFor = () => comparisons.filter((c) => c.suite === suite && c.model === model);
  const compareOne = () => dataFor().find((c) => c.arm === arm);
  const signed = (x) => (x == null ? '—' : x > 0 ? '+' + x : String(x).replace('-', '−'));
  const tone = (x) => (x === 0 ? '' : x > 0 ? 'gain' : 'loss');
  const keys = ['accuracy', 'evidence', 'compliance'];
  function verdictBar() {
    const c = compareOne(),
      row = c?.full;
    const title = c
      ? lab[arm] + ' — ' + decisions[row.decision.verdict].toLowerCase()
      : t('Baseline control', 'Control de referencia');
    const trend =
      row &&
      (row.decision.positive === 5
        ? t(
            'Gains exceeded control variation in all five rounds.',
            'La mejora superó la variación del control en las cinco rondas.'
          )
        : t(
            `Gains exceeded control variation in ${row.decision.positive} of 5 rounds.`,
            `La mejora superó la variación del control en ${row.decision.positive} de 5 rondas.`
          ));
    const info = c
      ? t(
          `${row.gains} ${row.gains === 1 ? 'gain' : 'gains'} and ${row.losses || 'no'} ${row.losses === 1 ? 'loss' : 'losses'} against baseline. ${trend}`,
          `${row.gains} ${row.gains === 1 ? 'mejora' : 'mejoras'} y ${row.losses || 'ningún'} ${row.losses > 1 ? 'retrocesos' : 'retroceso'} frente a la base. ${trend}`
        )
      : t(
          'The repeat estimates variation with no change in instructions.',
          'La réplica estima cuánto cambia el resultado sin añadir instrucciones.'
        );
    return `<div class="verdict"><span class="verdictI ${row?.decision.verdict === 'recommend' ? 'approved' : ''}" aria-hidden="true">${row?.decision.verdict === 'recommend' ? '✓' : 'i'}</span><div><h3>${title}</h3><p>${info}</p></div><button id="rule">${t('View rule', 'Ver criterio')} ${arrow}</button></div>`;
  }
  const netLabel = (x) => `<b class="change ${tone(x)}">${signed(x)}</b>`;
  const href = (c) =>
    `<a href="${c}/${view === 'components' ? 'index.' + lang + '.html' : 'index.html?lang=' + lang}" target="_blank" rel="noopener">${t('Full report', 'Informe completo')}</a>`;
  function dimensionView() {
    const c = compareOne();
    return `<div class="section-top"><h2>${t('Changes by dimension', 'Cambios por dimensión')}</h2><button id="rule">${t('View rule', 'Ver criterio')}</button></div>
 <p class="introtext">${t('Select a condition to compare it with the baseline. Each change counts fields or answers, depending on the dimension.', 'Selecciona una condición para comparar sus aciertos con la base. Los cambios se expresan en campos o respuestas, según la dimensión.')}</p>
 <div class="ledger"><div class="row cap"><span>${t('Condition', 'Condición')}</span><span>${t('Value', 'Dato')}</span><span>${t('Sources', 'Fuentes')}</span><span>${t('Comply', 'Cumple')}</span><span>${t('Joint', 'Conjunto')}</span></div>
 ${dataFor()
   .map(
     (z) =>
       `<button class="row" data-study="${z.arm}" aria-pressed="${z.arm === arm}"><span>${lab[z.arm]}</span>${keys.map((k) => netLabel(z.full.dimensions[k].delta)).join('')}${netLabel(z.full.net)}</button>`
   )
   .join('')}</div>
 <div class="section-top sub"><h2>${lab[arm]}</h2><span class="meta">${t('Baseline → condition', 'Base → condición')}</span></div>
 ${keys
   .map((k) => {
     const r = c.full.dimensions[k];
     const desc =
       decisions[r.decision.verdict] +
       (r.decision.verdict === 'mixed' && r.decision.direction
         ? r.decision.direction === 'gain'
           ? t(', rising', ', al alza')
           : t(', falling', ', a la baja')
         : '');
     return `<button data-metric="${k}" class="measure" aria-pressed="${metric === k}"><strong>${labels[k]}</strong><span>${r.correct.base} → ${count(r.correct.skill, r.eligible)}</span><span>${desc} ›</span></button>`;
   })
   .join('')}
 <div class="note"><p>${t('The joint result requires both exact values and supporting evidence. Compliance counts answers. A partial gain alone cannot justify a recommendation.', 'La verificación conjunta exige el valor exacto y las fuentes correctas. El cumplimiento cuenta respuestas. Una mejora parcial no basta para recomendar el conjunto.')}</p></div>`;
  }
  function roundTable(r) {
    return `<div class="breakdown"><div><b>${t('Round', 'Ronda')}</b><b>${t('Base', 'Base')}</b><b>${t('Repeat', 'Réplica')}</b><b>${t('Test', 'Prueba')}</b><b>Δ</b></div>${r.rounds.map((rr, i) => `<div><span>${i + 1}</span><span>${rr.correct.base}</span><span>${rr.correct.repeat ?? '—'}</span><span>${rr.correct.skill}</span>${netLabel(rr.delta)}</div>`).join('')}</div>`;
  }
  function dimensionSide() {
    const c = compareOne(),
      d = c.full.dimensions[metric],
      v = d.decision;
    return `<div class="eyebrow">${lab[arm]} — ${d.unit === 'answer' ? t('Answers', 'Respuestas') : t('Fields', 'Campos')}</div><h2 class="casetitle">${labels[metric]}</h2>
 <p class="about">${descriptions[metric]}</p>
 <div class="detail">${decisions[v.verdict]}${v.verdict === 'mixed' && v.direction ? (v.direction === 'loss' ? t(', downward trend', ', tendencia negativa') : t(', upward trend', ', tendencia positiva')) : ''}<b>${d.gains} ${d.gains === 1 ? t('gain', 'mejora') : t('gains', 'mejoras')}, ${d.losses} ${d.losses === 1 ? t('loss', 'retroceso') : t('losses', 'retrocesos')}</b></div>
 ${roundTable(d)}
 <p class="about">${t(`Repeat variation was ±${v.noise}. There were ${v.positive} rounds above this range and ${v.negative} below it. A signal requires ${v.threshold} rounds in one direction and changes in two cases.`, `Variación máxima de la réplica ±${v.noise}. Se superó en ${v.positive} rondas a favor y ${v.negative} en contra. Se requieren ${v.threshold} en una dirección y cambios en dos casos.`)}</p>
 <div class="bottom">${href(c.id)}<button id="map">${t('View map', 'Ver mapa')} ${arrow}</button></div>`;
  }
  const group = () => groups[model + '-' + suite];
  function componentView() {
    return `<div class="section-top"><h2>${t('What does each part add?', '¿Qué aporta cada parte?')}</h2><span class="meta">${group().contrasts.length} ${t('pairs', 'pares')}</span></div>
 <p class="introtext">${t('Each pair differs in just one component. The row shows the change when it is added. Select a row to inspect the rounds.', 'El motor busca pares que solo difieren en un componente. Cada fila muestra el cambio al añadirlo. Elige una fila para ver las rondas.')}</p>
 <div class="ledger"><div class="row cap"><span>${t('Added', 'Se añade')}</span><span>${t('Value', 'Dato')}</span><span>${t('Sources', 'Fuentes')}</span><span>${t('Comply', 'Cumple')}</span><span>${t('Joint', 'Conjunto')}</span></div>
 ${group()
   .contrasts.map(
     (c, i) =>
       `<button class="row contrast" data-part="${i}" aria-pressed="${part === i}"><span>${partTitle[c.component]}<small>${lab[c.from]} → ${lab[c.to]}</small></span>${keys.map((k) => netLabel(c.dimensions[k].delta)).join('')}${netLabel(c.overall.delta)}</button>`
   )
   .join('')}</div>
 <div class="guidance"><h3>${t('What remains untested', 'Qué queda por aislar')}</h3><p>${t('The index-joins instructions still need a run without the table. That control would isolate the contribution of the table when the instructions are already present.', 'Falta probar las instrucciones de index-joins sin la tabla. Ese control permitiría medir qué aporta la tabla cuando el modelo ya tiene las instrucciones.')}</p></div>`;
  }
  function componentSide() {
    const c = group().contrasts[part],
      x = c.overall;
    return `<div class="eyebrow">${t('Contrast', 'Contraste')} ${count(part + 1, group().contrasts.length)}</div><h2 class="casetitle">${partTitle[c.component]}</h2>
 <p class="about">${lab[c.from]} → ${lab[c.to]}</p>
 <div class="detail">${t('Supported fields', 'Campos con respaldo')}<b>${x.correct.base} → ${count(x.correct.skill, x.eligible)}</b></div>
 ${roundTable(x)}<h3>${decisions[c.decision.verdict]}</h3>
 <p class="about">${c.controlled ? t('The repeat uses the same control. The verdict applies to the selected model and task only.', 'La réplica usa el mismo control. El dictamen se limita al modelo y la tarea seleccionados.') : t('The table-only control has no independent repeat. We can measure the difference but cannot estimate the variation of that control.', 'La tabla sola no tiene réplica. Podemos medir la diferencia, pero desconocemos la variación de ese control.')}</p>
 <div class="bottom">${href(model + '-' + suite)}<button id="map">${t('View map', 'Ver mapa')} ${arrow}</button></div>`;
  }
  function activationView() {
    const x = activation;
    return `<div class="section-top"><h2>${t('Automatic activation', 'Activación automática')}</h2><span class="meta">${x.completed} ${t('answers, 2 seeds', 'respuestas, 2 semillas')}</span></div>
 <p class="introtext">${t('A separate pilot measured whether the assistant requested a policy and returned the exact label. Each tool logged policy delivery.', 'Un piloto independiente mide si el asistente pidió una política y si devolvió la etiqueta exacta. Cada entrega se registró dentro de la herramienta.')}</p>
 <div class="callrate"><div><strong>${count(x.auto.expectedOnly, x.auto.positive)}</strong><p>${t('Correct selections', 'Selecciones correctas')}</p></div><div><strong>${count(x.auto.falseActivations, x.auto.negative)}</strong><p>${t('Unnecessary activations', 'Activaciones innecesarias')}</p></div></div>
 <div class="section-top"><h2>${t('Correct answers', 'Respuestas correctas')}</h2></div>
 <div class="ledger"><div class="row three cap"><span>${t('Condition', 'Condición')}</span><span>${t('Tasks', 'Tareas')}</span><span>${t('Controls', 'Controles')}</span></div>
 ${Object.entries({
   base: t('No policy', 'Sin política'),
   auto: t('Automatic selection', 'Selección automática'),
   forced: t('Policy included', 'Política incluida')
 })
   .map(
     ([k, label]) =>
       `<div class="row three"><span>${label}</span><b>${count(x.answers[k].correct, x.answers[k].total)}</b><b>${x.controls[k] ? count(x.controls[k].correct, x.controls[k].total) : '—'}</b></div>`
   )
   .join('')}</div>
 <div class="guidance"><h3>${t('Pilot scope', 'Alcance del piloto')}</h3><p>${t('Six synthetic software tasks and three controls. Apple tools delivered instructions on demand. Answers were free text. The pilot did not test native discovery of SKILL.md files in other products.', 'Seis tareas ficticias de software y tres controles. Las herramientas de Apple entregaron instrucciones bajo demanda. La salida fue texto libre. No se comprobó el descubrimiento nativo de archivos SKILL.md de otros productos.')}</p></div>`;
  }
  function activationSide() {
    const s = activation.results[sample],
      z = activation.records.find((x) => x.id === s.id),
      task = activation.tests.find((c) => c.id === s.id.split('/')[0]);
    return `<div class="inspecttop"><span class="eyebrow">${t('Request', 'Solicitud')} ${count(sample + 1, activation.results.length)}</span>${stepper('sample', t('Request', 'Solicitud'))}</div>
 <h2 class="casetitle">${esc(task.id)}</h2>
 <div class="context"><span>${{ base: 'Base', auto: t('Automatic', 'Automática'), forced: t('Included', 'Incluida') }[s.arm]}</span><span>${t('Seed', 'Semilla')} ${s.id.split('/')[1]}</span></div>
 <p class="about">${esc(task.prompt)}</p>
 <div class="detail">${t('Requested policy', 'Política solicitada')}<b>${esc(s.delivered.join(', ') || t('None', 'Ninguna'))}</b></div>
 <div class="detail">${t('Required policy', 'Política necesaria')}<b>${esc(task.target || t('None', 'Ninguna'))}</b></div>
 <div class="detail">${t('Expected label', 'Etiqueta esperada')}<b>${esc(task.key)}</b></div>
 <h3 class="agentStatus ${s.correct ? 'pass' : 'fail'}">${s.correct ? t('✓ Correct answer', '✓ Respuesta correcta') : t('× Answer mismatch', '× Respuesta distinta')}</h3><p class="literal">${esc(z.answer ?? 'Error')}</p>
 <p class="about">${t('Leading and trailing spaces are ignored. A sentence containing the label still fails the required format.', 'Se ignoran espacios exteriores. Una frase que incluye la etiqueta sigue incumpliendo el formato solicitado.')}</p>
 <div class="eyebrow">${t('Same task and seed', 'Misma tarea y semilla')}</div><div class="fieldtabs switcher">${activation.results.map((other, i) => (other.id.split('/').slice(0, 2).join('/') === s.id.split('/').slice(0, 2).join('/') ? `<button data-sample="${i}" aria-pressed="${i === sample}">${{ base: 'Base', auto: t('Automatic', 'Automática'), forced: t('Included', 'Incluida') }[other.arm]}</button>` : '')).join('')}</div>`;
  }

  function render() {
    $('save').hidden = view === 'pilot';
    $('order').textContent =
      view === 'pilot'
        ? t('Local pilot', 'Piloto local')
        : t('Trial ', 'Ensayo ') + count(suite === 'npm' ? 1 : 2, 2);
    $('suiteLabel').textContent =
      view === 'pilot'
        ? t('Tool selection', 'Selección de herramientas')
        : suite === 'npm'
          ? t('npm dependencies', 'Dependencias de npm')
          : t('IANA time zones', 'Zonas horarias de IANA');
    $('suite').disabled = $('model').disabled = view === 'pilot';
    $('modelLabel').textContent =
      view === 'pilot' ? 'Apple SystemLanguageModel' : models[model].replace(' Instruct', '');
    $('model').value = model;
    $('suite').value = suite;
    ['compare', 'path', 'components', 'dimensions', 'pilot'].forEach((id) =>
      $(id).setAttribute('aria-pressed', String(view === id))
    );
    $('canvas').innerHTML = {
      compare: table,
      path,
      dimensions: dimensionView,
      components: componentView,
      pilot: activationView
    }[view]();
    $('inspector').innerHTML = {
      compare: inspect,
      path: inspectAgent,
      dimensions: dimensionSide,
      components: componentSide,
      pilot: activationSide
    }[view]();
    document.body.classList.toggle('pilot', view === 'pilot');
    draw();
  }

  function openDialog(kind) {
    const original = kind === 'original';
    $('body').innerHTML = original
      ? `<h2>${t('Original answer', 'Respuesta original')}</h2><p>${esc(variantData().change.Q)} — ${lab[arm]}${t(', round ', ', ronda ')}${round} (${models[model]})</p>
<pre>${esc(packet().raw)}</pre>
<h3>${t('Available documents', 'Documentos disponibles')}</h3>${sources(['A', 'B', 'C', 'D', 'E', 'F'], 'docs')}
<p class="fine">${t('Seed', 'Semilla')} ${packet().seed} — ${String(packet().ms).replace('.', t('.', ','))} ms</p>`
      : `<h2>${t('How to read this trial', 'Cómo leer este ensayo')}</h2>
<p>${t('We compared three skills across two lookup tasks using npm 11.9.0 and IANA 2026f. Qwen2.5 and SmolLM2 generated 720 answers on a Mac. Each view shows 180 answers.', 'Comparamos tres skills en dos tareas de búsqueda, con datos de npm 11.9.0 e IANA 2026f. Qwen2.5 y SmolLM2 generaron 720 respuestas en el Mac. Cada vista muestra 180 respuestas.')}</p>
<h3>${t('One mark per field', 'Una marca por campo')}</h3><p>${t('“Value” counts correct values. “+ ref.” counts those that also cite the required sources. Both have a maximum of 60. Each block groups five rounds from left to right. Cases 4 to 6 were held out for the final evaluation.', 'La columna «Dato» suma los valores correctos. «+ cita» cuenta los que además citan exactamente las fuentes necesarias. Ambas tienen un máximo de 60. Cada bloque agrupa cinco rondas de izquierda a derecha. Los casos 4 a 6 se reservaron para el final.')}</p>
<h3>${t('Conditions', 'Condiciones')}</h3><p>${t('The repeat uses another seed for the same baseline. ', 'La réplica repite la base con otra semilla. ')}<b>evidence-check</b>${t(' adds general instructions and ', ' añade instrucciones generales y ')}<b>trace-joins</b>${t(' guides the source lookup. ', ' guía el cruce de fuentes. ')}<b>index-joins</b>${t(' adds a lookup table and its own instructions. Table only isolates the table.', ' añade una tabla de cruces y sus propias instrucciones. «Solo tabla» aísla el efecto de esa tabla.')}</p>
<h3>${t('When to recommend a skill', 'Cuándo recomendar una skill')}</h3><p>${t('Caseflip requires complete evidence, gains beyond the maximum control variation in four out of five rounds, improvements in at least two cases and no losses. A missing required citation counts as a failure. A real but unclassified source stays unresolved. Format errors prevent content checks.', 'Caseflip exige evidencia completa, superar la variación máxima del control en cuatro de cinco rondas, ganar en dos casos o más y no perder ningún campo. Una lista de citas vacía cuenta como un fallo cuando el campo exige fuentes. Una fuente real sin clasificar sigue pendiente. Los fallos de formato impiden evaluar el contenido.')}</p>
<p class="fine">${t('Local trial · English tasks with constrained JSON output · Each skill was supplied as text. The Activation tab shows a separate pilot with the Apple model.', 'Ensayo local · Casos en inglés con salida JSON restringida · Se usó el texto de cada skill. La pestaña Activación muestra un piloto separado con el modelo de Apple.')}</p>`;
    $('modal').showModal();
    $('modal').scrollTop = 0;
  }
  function download() {
    const rows = [
      [
        t('model', 'modelo'),
        t('collection', 'colección'),
        t('case', 'caso'),
        t('condition', 'condición'),
        t('round', 'ronda'),
        t('field', 'campo'),
        t('value', 'valor'),
        t('expected', 'esperado'),
        t('citations', 'citas'),
        t('required', 'requeridas'),
        t('status', 'clasificación')
      ]
    ];
    for (const a of arms)
      for (const v of seq(6))
        for (const r of seq(5))
          for (const k of fields[suite]) {
            const p = packet(a, v, r),
              entry = p.valid ? JSON.parse(p.raw).fields[k] : { value: '', citations: [] },
              rule = variantData(v).expect[k];
            rows.push([
              models[model],
              suite,
              variantData(v).change.Q,
              lab[a],
              r,
              k,
              entry.value,
              rule.value,
              entry.citations.join(' '),
              rule.support.join(' '),
              types[p.score[k]]
            ]);
          }
    const text = rows
      .map((row) =>
        row
          .map(
            (x) =>
              '"' +
              String(x)
                .replace(/^[=+@\-\t\r]/, "'$&")
                .replaceAll('"', '""') +
              '"'
          )
          .join(',')
      )
      .join('\r\n');
    caseflipDownload(
      'caseflip-' + model + '-' + suite + '-' + lang + '.csv',
      '\ufeff' + text,
      'text/csv;charset=utf-8'
    );
  }
  $('summary').onclick = (e) => {
    e.preventDefault();
    caseflipDownload($('summary').download, summaries[lang], 'text/markdown;charset=utf-8');
  };
  $('suite').onchange = (e) => {
    suite = e.target.value;
    render();
  };
  $('model').onchange = (e) => {
    model = e.target.value;
    render();
  };
  $('modal').onclick = (e) => {
    if (e.target === $('modal')) $('modal').close();
  };
  window.addEventListener('resize', draw);
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (['method', 'rule', 'original', 'meta'].includes(b.id)) return openDialog(b.id);
    if (b.id === 'close') return $('modal').close();
    if (b.id === 'save') return download();
    if (b.id === 'lang') {
      lang = t('es', 'en');
      caseflipLanguage.select(lang);
      localize();
      render();
      return;
    }
    let focus = null;
    if (['compare', 'back', 'map'].includes(b.id)) {
      if (view === 'components' && b.id === 'map') arm = group().contrasts[part].to;
      view = 'compare';
      focus = '#compare';
    } else if (['path', 'trace'].includes(b.id)) {
      view = 'path';
      agent = 'Evidence';
      focus = '#path';
    } else if (['dimensions', 'components', 'pilot'].includes(b.id)) {
      view = b.id;
      if (view === 'dimensions' && ['base', 'repeat'].includes(arm)) arm = 'index-joins';
      focus = '#' + view;
    } else if (d.sample) {
      sample = +d.sample;
      focus = '[data-sample="' + sample + '"]';
    } else if (d.study) {
      arm = d.study;
      focus = '[data-study="' + arm + '"]';
    } else if (d.part) {
      part = Number(d.part);
      focus = '[data-part="' + d.part + '"]';
    } else if (d.metric) {
      metric = d.metric;
      focus = '[data-metric="' + metric + '"]';
    } else if (d.cell) {
      pick(...d.cell.split('/'));
      focus = '.picked';
    } else if (d.stage) {
      agent = d.stage;
      focus = '[data-stage="' + agent + '"]';
    } else if (d.arm) {
      arm = d.arm;
      focus = '[data-arm="' + arm + '"]';
    } else if (d.var) {
      variant = +d.var;
      focus = '[data-var="' + variant + '"]';
    } else if (d.f !== undefined) {
      field = +d.f;
      focus = '[data-f="' + field + '"]';
    } else if (d.step) {
      const k = d.step.slice(0, -1),
        delta = d.step.endsWith('+') ? 1 : -1;
      if (k === 'sample')
        sample = (sample + delta + activation.results.length) % activation.results.length;
      if (k === 'round') round = 1 + ((round - 1 + delta + 5) % 5);
      if (k === 'case') variant = 1 + ((variant - 1 + delta + 6) % 6);
      if (k === 'agent') agent = stageNames[(stageNames.indexOf(agent) + delta + 8) % 8];
      focus = '[data-step="' + d.step + '"]';
    } else return;
    render();
    if (focus) document.querySelector(focus)?.focus({ preventScroll: true });
    if (innerWidth < 970) {
      if (d.cell || d.stage || d.part || d.study || d.sample)
        $('inspector').scrollIntoView({ block: 'start' });
      if (['trace', 'map'].includes(b.id)) $('canvas').scrollIntoView({ block: 'start' });
    }
  });
  document.addEventListener('keydown', (e) => {
    if (
      !e.target.matches('[data-cell]') ||
      !['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)
    )
      return;
    e.preventDefault();
    const x = Math.min(
      29,
      Math.max(0, (variant - 1) * 5 + round - 1 + (e.key === 'ArrowRight') - (e.key === 'ArrowLeft'))
    );
    const y = Math.min(
      11,
      Math.max(0, arms.indexOf(arm) * 2 + field + (e.key === 'ArrowDown') - (e.key === 'ArrowUp'))
    );
    pick(arms[Math.floor(y / 2)], Math.floor(x / 5) + 1, (x % 5) + 1, y % 2);
    render();
    document.querySelector('.picked').focus();
  });
  localize();
  render();
})();
