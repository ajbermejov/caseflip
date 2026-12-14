(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const { answers, cases, fields, arms, models, comparisons, groups, activation, archived } = JSON.parse(
    $('data').textContent
  );
  const lab = {
    base: 'Sin skill',
    repeat: 'Réplica',
    'evidence-check': 'evidence-check',
    'trace-joins': 'trace-joins',
    'index-joins': 'index-joins',
    'index-only': 'Solo tabla'
  };
  const title = {
    range: 'Rango solicitado',
    version: 'Versión instalada',
    code: 'Código de país',
    country: 'País'
  };
  const types = {
    invalid: 'Formato no evaluable',
    ok: 'Verificado',
    part: 'Dato correcto sin respaldo',
    miss: 'Dato incorrecto o ausente'
  };
  const esc = (x) =>
    String(x)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const no = (x) => String(x).padStart(2, '0');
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
      ', ronda ' +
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
          `<button class="vlabel ${i === variant ? 'here' : ''}" data-var="${i}" aria-label="Caso ${i}, ${esc(variantData(i).change.Q)}" title="${esc(variantData(i).change.Q)}">${no(i)}</button>`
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
        return `<div class="line ${a === arm ? 'sel' : ''}">
<button class="rowname" data-arm="${a}" aria-pressed="${a === arm}">${lab[a]}</button>${groups}<span class="num">${right}</span><span class="num cited">${both}</span></div>`;
      })
      .join('');
    return `<div class="section-top"><h2>Mapa de resultados</h2><span class="meta">6 casos <i></i> 5 rondas <i></i> 2 campos</span></div>
<div class="legend"><span><i class="ok"></i>Verificado</span><span><i class="part"></i>Dato correcto sin respaldo</span><span><i class="miss"></i>Dato incorrecto o ausente</span></div>
<div class="matrix">
<div class="line cols"><b>Condición</b>${head}<b>Dato</b><b>+ Cita</b></div>${rows}
</div>
<div class="note"><svg width="48" height="22" viewBox="0 0 48 22" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="8" stroke-dasharray="8 2" d="M0 5H48M0 17H48"/><path stroke="var(--hot)" stroke-width="8" d="M20 17h8"/></svg>
<p>Cada bloque reúne cinco rondas de un caso. Arriba, ${title[fields[suite][0]].toLowerCase()}. Abajo, ${title[fields[suite][1]].toLowerCase()}. Selecciona una marca para ver sus fuentes.<span class="mobhelp"> Los totales incluyen los seis casos.</span></p></div>
${verdictBar()}`;
  }
  const stepper = (key, label) =>
    `<div class="steps"><button data-step="${key}-" aria-label="${label} anterior">‹</button><button data-step="${key}+" aria-label="${label} siguiente">›</button></div>`;
  function sources(ids, mode) {
    const info = variantData().change;
    if (!ids.length) return '<p class="none">La respuesta no incluye ninguna cita.</p>';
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
      return `<h2 class="casetitle">Formato inválido</h2><p>El contenido queda sin evaluar. La respuesta cuenta como fallo de formato.</p><div class="bottom"><button id="original">Respuesta original ↗</button></div>`;
    const v = variantData(),
      rule = v.expect[name],
      entry = JSON.parse(data.raw).fields[name];
    const st = data.score[name];
    const same = entry.citations.join() === rule.support.join();
    const explanation =
      st === 'ok'
        ? 'El valor y las fuentes coinciden.'
        : st === 'part'
          ? entry.citations.length
            ? 'El dato es correcto, pero las citas no lo justifican.'
            : 'El dato es correcto, pero falta la fuente.'
          : entry.value === null
            ? 'El modelo se abstuvo. El dato figura en las fuentes.'
            : 'El valor difiere de lo que indican las fuentes.';
    return `<div class="inspecttop"><span class="eyebrow">Caso ${no(variant)} / 06</span>${stepper('case', 'Caso')}</div>
<h2 class="casetitle">${esc(v.change.Q)}</h2>
<div class="context"><span>${lab[arm]}</span><span>Ronda ${round} / 5</span>${stepper('round', 'Ronda')}</div>
<div class="fieldtabs">${fields[suite].map((f, i) => `<button data-f="${i}" aria-pressed="${field === i}">${title[f]}</button>`).join('')}</div>
<div class="value"><strong>${entry.value === null ? '∅' : esc(entry.value)}</strong>
<span class="flag ${st}">${st === 'ok' ? '✓ Verificado' : st === 'part' ? 'Cita fallida' : 'Falló'}</span></div>
<p class="why">${explanation}</p>
<div class="proof"><div class="eyebrow">${same ? 'Fuentes citadas y requeridas' : 'Fuentes citadas'}</div>${sources(entry.citations, same ? 'good' : 'given')}
${same ? '' : `<div class="eyebrow expected">Fuentes requeridas</div>${sources(rule.support, 'good')}`}</div>
${st === 'miss' ? `<p class="expect">Valor esperado &nbsp; <strong>${esc(rule.value)}</strong></p>` : ''}
<div class="bottom"><button id="original">Respuesta original ↗</button><button id="trace">Ver agentes ${arrow}</button></div>`;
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
  const names = [
    'Coordinación',
    'Formato',
    'Valor',
    'Fuentes',
    'Permisos',
    'Comparación',
    'Revisión',
    'Dictamen'
  ];
  const about = [
    'Coordina las reglas locales y entrega la respuesta a cada etapa en el orden previsto.',
    'Valida el formato de la respuesta y comprueba que las referencias del caso existen.',
    'Compara el valor de cada campo con la respuesta fijada antes del ensayo.',
    'Comprueba que cada cita existe y que el conjunto de fuentes respalda el valor indicado.',
    'Revisa las acciones propuestas y las declaradas. Estas tareas de lectura no incluían acciones ni una política de ejecución.',
    'Compara este caso con el primero de su colección. Revisa si cambió el valor que debía cambiar.',
    'Señala qué fallos necesitan corrección y qué comprobaciones necesitan más evidencia.',
    'Reúne los resultados de esta respuesta. La recomendación de la skill se calcula por separado con todas las rondas.'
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
          `<div class="level"><span class="lvl">${no(i + 1)}</span>${ids
            .map((id) => {
              const b = stageNames.indexOf(id);
              return `<button data-stage="${id}" aria-pressed="${agent === id}" class="stage ${status(id)}"><strong>${id}</strong> <span>${names[b]}</span><i>${icons[status(id)]}</i></button>`;
            })
            .join('')}</div>`
      )
      .join('');
    return `<div class="section-top"><h2>Recorrido de la respuesta</h2><button id="back">← Volver al mapa</button></div>
<div class="diagram"><svg class="paths" aria-hidden="true"></svg>${lines}</div>
<div class="legend route"><span>✓ Ejecutado</span><span>× Fallo</span><span>? Sin verificar</span><span>– Omitido</span></div>
<div class="note"><p>Las líneas indican qué resultados recibe cada agente. Son reglas locales de Caseflip. Esta evaluación no consulta a otro modelo.</p></div>`;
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
    const words = { value: 'Valor', citation: 'Cita', support: 'Respaldo', relation: 'Cambio' };
    const st = status(agent);
    return `<div class="inspecttop"><span class="eyebrow">Agente ${no(i + 1)} / 08</span>${stepper('agent', 'Agente')}</div>
 <h2 class="casetitle">${agent}</h2><div class="context"><span>${esc(variantData().change.Q)}</span><span>${lab[arm]} · Ronda ${round}</span></div>
 <h3 class="agentStatus ${st}">${icons[st]} &nbsp;${{ pass: 'Ejecutado', fail: 'Fallo detectado', unknown: 'Sin verificar', skip: 'Etapa omitida' }[st]}</h3>
 <p class="about">${about[i]}</p>
 ${rows
   .map(([, id, result]) => {
     const [key, k] = id.split('.');
     return `<div class="detail">${title[key]} · ${words[k]} <b class="${result}">${{ failed: 'Falló', verified: 'Verificado', unverifiable: 'Sin verificar' }[result]}</b></div>`;
   })
   .join('')}
 ${agent === 'Reporter' ? `<p class="about">Ruta asignada · ${d.route}</p>` : ''}
 <div class="bottom"><button id="original">Respuesta original ↗</button><button id="map">Ver mapa ${arrow}</button></div>`;
  }
  let part = 3,
    metric = 'accuracy',
    sample = 0;
  const dataFor = () => comparisons.filter((c) => c.suite === suite && c.model === model);
  const compareOne = () => dataFor().find((c) => c.arm === arm);
  const decisions = {
    inconclusive: 'Sin conclusión',
    recommend: 'Mejora consistente',
    deterioration: 'Deterioro',
    improvement: 'Mejora',
    regression: 'Regresión',
    mixed: 'Resultado mixto',
    insufficient: 'Evidencia insuficiente',
    blocked: 'Bloqueado',
    descriptive: 'Solo descriptivo'
  };
  const signed = (x) => (x == null ? '—' : x > 0 ? '+' + x : String(x).replace('-', '−'));
  const tone = (x) => (x === 0 ? '' : x > 0 ? 'gain' : 'loss');
  const keys = ['accuracy', 'evidence', 'compliance'];
  const labels = { accuracy: 'Exactitud', evidence: 'Fuentes', compliance: 'Cumplimiento' };
  const descriptions = {
    accuracy: 'Valor exacto de cada campo, con independencia de las citas.',
    evidence:
      'Conjunto de referencias elegido para cada campo. Se comprueba aunque el valor sea erróneo.',
    compliance:
      'Formato, campos obligatorios, presencia de citas con identificadores válidos y límites observables. Se cuenta una vez por respuesta.'
  };
  function verdictBar() {
    const c = compareOne(),
      row = c?.full;
    const title = c ? decisions[row.decision.verdict] + ' · ' + lab[arm] : 'Control de referencia';
    const info = c
      ? `${row.gains} ganancias y ${row.losses} pérdidas frente a la base. ${row.decision.positive} de 5 rondas superan la variación del control a favor.`
      : 'La réplica estima cuánto cambia el resultado sin añadir instrucciones.';
    return `<div class="verdict"><span class="verdictI ${row?.decision.verdict === 'recommend' ? 'approved' : ''}" aria-hidden="true">${row?.decision.verdict === 'recommend' ? '✓' : 'i'}</span><div><h3>${title}</h3><p>${info}</p></div><button id="rule">Ver criterio ${arrow}</button></div>`;
  }
  const netLabel = (x) => `<b class="change ${tone(x)}">${signed(x)}</b>`;
  const href = (c) => `<a href="${c}/index.html" target="_blank" rel="noopener">Informe completo ↗</a>`;
  function dimensionView() {
    const c = compareOne();
    return `<div class="section-top"><h2>Cambios por dimensión</h2><button id="rule">Ver criterio ↗</button></div>
 <p class="introtext">Selecciona una condición para comparar sus aciertos con la base. Los cambios se expresan en campos o respuestas, según la dimensión.</p>
 <div class="ledger"><div class="row cap"><span>Condición</span><span>Dato</span><span>Fuentes</span><span>Cumple</span><span>Conjunto</span></div>
 ${dataFor()
   .map(
     (z) =>
       `<button class="row" data-study="${z.arm}" aria-pressed="${z.arm === arm}"><span>${lab[z.arm]}</span>${keys.map((k) => netLabel(z.full.dimensions[k].delta)).join('')}${netLabel(z.full.net)}</button>`
   )
   .join('')}</div>
 <div class="section-top sub"><h2>${lab[arm]}</h2><span class="meta">Base → condición</span></div>
 ${keys
   .map((k) => {
     const r = c.full.dimensions[k];
     const desc =
       decisions[r.decision.verdict] +
       (r.decision.verdict === 'mixed' && r.decision.direction
         ? r.decision.direction === 'gain'
           ? ' ↗'
           : ' ↘'
         : '');
     return `<button data-metric="${k}" class="measure" aria-pressed="${metric === k}"><strong>${labels[k]}</strong><span>${r.correct.base} → ${r.correct.skill} / ${r.eligible}</span><span>${desc} ›</span></button>`;
   })
   .join('')}
 <div class="note"><p>Conjunto exige valor y respaldo exactos. El cumplimiento cuenta respuestas. Una mejora parcial no basta para recomendar el conjunto.</p></div>`;
  }
  function roundTable(r) {
    return `<div class="breakdown"><div><b>Ronda</b><b>Base</b><b>Réplica</b><b>Prueba</b><b>Δ</b></div>${r.rounds.map((rr, i) => `<div><span>${no(i + 1)}</span><span>${rr.correct.base}</span><span>${rr.correct.repeat ?? '—'}</span><span>${rr.correct.skill}</span>${netLabel(rr.delta)}</div>`).join('')}</div>`;
  }
  function dimensionSide() {
    const c = compareOne(),
      d = c.full.dimensions[metric],
      v = d.decision;
    return `<div class="eyebrow">${lab[arm]} / ${d.unit === 'answer' ? 'Respuestas' : 'Campos'}</div><h2 class="casetitle">${labels[metric]}</h2>
 <p class="about">${descriptions[metric]}</p>
 <div class="detail">${decisions[v.verdict]}${v.verdict === 'mixed' && v.direction ? (v.direction === 'loss' ? ' · tendencia negativa' : ' · tendencia positiva') : ''}<b>+${d.gains} &nbsp; −${d.losses}</b></div>
 ${roundTable(d)}
 <p class="about">Variación máxima de la réplica ±${v.noise}. Se superó en ${v.positive} rondas a favor y ${v.negative} en contra. Se requieren ${v.threshold} en una dirección y cambios en dos casos.</p>
 <div class="bottom">${href(c.id)}<button id="map">Ver mapa ${arrow}</button></div>`;
  }
  const group = () => groups[model + '-' + suite];
  const partTitle = {
    table: 'Tabla de cruces',
    instructions: 'Texto de index-joins',
    'evidence-check': 'evidence-check',
    'trace-joins': 'trace-joins'
  };
  function componentView() {
    return `<div class="section-top"><h2>¿Qué aporta cada parte?</h2><span class="meta">${group().contrasts.length} pares</span></div>
 <p class="introtext">El motor busca pares que solo difieren en un componente. Cada fila muestra el cambio al añadirlo. Elige una fila para ver las rondas.</p>
 <div class="ledger"><div class="row cap"><span>Se añade</span><span>Dato</span><span>Fuentes</span><span>Cumple</span><span>Conjunto</span></div>
 ${group()
   .contrasts.map(
     (c, i) =>
       `<button class="row contrast" data-part="${i}" aria-pressed="${part === i}"><span>${partTitle[c.component]}<small>${lab[c.from]} → ${lab[c.to]}</small></span>${keys.map((k) => netLabel(c.dimensions[k].delta)).join('')}${netLabel(c.overall.delta)}</button>`
   )
   .join('')}</div>
 <div class="guidance"><h3>Qué queda por aislar</h3><p>Falta probar las instrucciones de index-joins sin la tabla. Ese control permitiría medir qué aporta la tabla cuando el modelo ya tiene las instrucciones.</p></div>`;
  }
  function componentSide() {
    const c = group().contrasts[part],
      x = c.overall;
    return `<div class="eyebrow">Contraste ${no(part + 1)} / ${no(group().contrasts.length)}</div><h2 class="casetitle">${partTitle[c.component]}</h2>
 <p class="about">${lab[c.from]} → ${lab[c.to]}</p>
 <div class="detail">Campos con respaldo<b>${x.correct.base} → ${x.correct.skill} / ${x.eligible}</b></div>
 ${roundTable(x)}<h3>${decisions[c.decision.verdict]}</h3>
 <p class="about">${c.controlled ? 'La réplica usa el mismo control. El dictamen se limita al modelo y la tarea seleccionados.' : 'La tabla sola no tiene réplica. Podemos medir la diferencia, pero desconocemos la variación de ese control.'}</p>
 <div class="bottom">${href(model + '-' + suite)}<button id="map">Ver mapa ${arrow}</button></div>`;
  }
  function activationView() {
    const x = activation;
    return `<div class="section-top"><h2>Activación automática</h2><span class="meta">${x.completed} respuestas · 2 semillas</span></div>
 <p class="introtext">Un piloto independiente mide si el asistente pidió una política y si devolvió la etiqueta exacta. Cada entrega se registró dentro de la herramienta.</p>
 <div class="callrate"><div><strong>${x.auto.expectedOnly} / ${x.auto.positive}</strong><p>Selecciones correctas</p></div><div><strong>${x.auto.falseActivations} / ${x.auto.negative}</strong><p>Activaciones innecesarias</p></div></div>
 <div class="section-top"><h2>Respuestas correctas</h2></div>
 <div class="ledger"><div class="row three cap"><span>Condición</span><span>Tareas</span><span>Controles</span></div>
 ${Object.entries({ base: 'Sin política', auto: 'Selección automática', forced: 'Política incluida' })
   .map(
     ([k, label]) =>
       `<div class="row three"><span>${label}</span><b>${x.answers[k].correct} / ${x.answers[k].total}</b><b>${x.controls[k] ? x.controls[k].correct + ' / ' + x.controls[k].total : '—'}</b></div>`
   )
   .join('')}</div>
 <div class="guidance"><h3>Alcance del piloto</h3><p>Seis tareas ficticias de software y tres controles. Las herramientas de Apple entregaron instrucciones bajo demanda. La salida fue texto libre. No se comprobó el descubrimiento nativo de archivos SKILL.md de otros productos.</p></div>`;
  }
  function activationSide() {
    const s = activation.results[sample],
      z = activation.records.find((x) => x.id === s.id),
      t = activation.tests.find((c) => c.id === s.id.split('/')[0]);
    return `<div class="inspecttop"><span class="eyebrow">Solicitud ${no(sample + 1)} / ${activation.results.length}</span>${stepper('sample', 'Solicitud')}</div>
 <h2 class="casetitle">${esc(t.id)}</h2>
 <div class="context"><span>${{ base: 'Base', auto: 'Automática', forced: 'Incluida' }[s.arm]}</span><span>Semilla ${s.id.split('/')[1]}</span></div>
 <p class="about">${esc(t.prompt)}</p>
 <div class="detail">Política solicitada<b>${esc(s.delivered.join(', ') || 'Ninguna')}</b></div>
 <div class="detail">Política necesaria<b>${esc(t.target || 'Ninguna')}</b></div>
 <div class="detail">Etiqueta esperada<b>${esc(t.key)}</b></div>
 <h3 class="agentStatus ${s.correct ? 'pass' : 'fail'}">${s.correct ? '✓ Respuesta correcta' : '× Respuesta distinta'}</h3><p class="literal">${esc(z.answer ?? 'Error')}</p>
 <p class="about">Se ignoran espacios exteriores. Una frase que incluye la etiqueta sigue incumpliendo el formato solicitado.</p>
 <div class="eyebrow">Misma tarea y semilla</div><div class="fieldtabs switcher">${activation.results.map((other, i) => (other.id.split('/').slice(0, 2).join('/') === s.id.split('/').slice(0, 2).join('/') ? `<button data-sample="${i}" aria-pressed="${i === sample}">${{ base: 'Base', auto: 'Automática', forced: 'Incluida' }[other.arm]}</button>` : '')).join('')}</div>`;
  }

  function render() {
    $('save').hidden = view === 'pilot';
    $('order').textContent =
      view === 'pilot' ? 'Piloto local' : 'Ensayo ' + (suite === 'npm' ? '01' : '02') + ' / 02';
    $('suiteLabel').innerHTML =
      view === 'pilot'
        ? 'Selección de <em>herramientas</em>'
        : suite === 'npm'
          ? 'Dependencias de <em>npm</em>'
          : 'Zonas horarias de <em>IANA</em>';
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
      ? `<h2>Respuesta original</h2><p>${esc(variantData().change.Q)} · ${lab[arm]} · Ronda ${round} · ${models[model]}</p>
<pre>${esc(packet().raw)}</pre>
<h3>Documentos disponibles</h3>${sources(['A', 'B', 'C', 'D', 'E', 'F'], 'docs')}
<p class="fine">Semilla ${packet().seed} · ${packet().ms} ms</p>`
      : `<h2>Cómo leer este ensayo</h2>
<p>Comparamos tres skills en dos tareas de búsqueda, con datos de npm 11.9.0 e IANA 2026f. Qwen2.5 y SmolLM2 generaron 720 respuestas en el Mac. Cada vista muestra 180 respuestas.</p>
<h3>Una marca por campo</h3><p>La columna «Dato» suma los valores correctos. «+ Cita» cuenta los que además citan exactamente las fuentes necesarias. Ambas tienen un máximo de 60. Cada bloque agrupa cinco rondas de izquierda a derecha. Los casos 04 a 06 se reservaron para el final.</p>
<h3>Condiciones</h3><p>La réplica repite la base con otra semilla. <b>evidence-check</b> añade instrucciones generales y <b>trace-joins</b> guía el cruce de fuentes. <b>index-joins</b> añade una tabla de cruces y sus propias instrucciones. «Solo tabla» aísla el efecto de esa tabla.</p>
<h3>Cuándo recomendar una skill</h3><p>Caseflip exige evidencia completa, superar la variación máxima del control en cuatro de cinco rondas, ganar en dos casos o más y no perder ningún campo. Una lista de citas vacía cuenta como un fallo cuando el campo exige fuentes. Una fuente real sin clasificar sigue pendiente. Los fallos de formato impiden evaluar el contenido.</p>
<p class="fine">Ensayo local · Casos en inglés con salida JSON restringida · Se usó el texto de cada skill. La pestaña Activación muestra un piloto separado con el modelo de Apple.</p>`;
    $('modal').showModal();
    $('modal').scrollTop = 0;
  }
  function download() {
    const rows = [
      [
        'modelo',
        'colección',
        'caso',
        'condición',
        'ronda',
        'campo',
        'valor',
        'esperado',
        'citas',
        'requeridas',
        'clasificación'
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
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }));
    link.download = 'caseflip-' + model + '-' + suite + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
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
  render();
})();
