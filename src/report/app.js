// Static browser entry. All interpolated user strings must go through esc.
(() => {
  'use strict';
  const $ = (sel) => document.querySelector(sel);
  const runs = JSON.parse($('#data').textContent);
  const trial = runs[0].study;
  const state = {
    lang: document.documentElement.lang,
    theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    caseIndex: 0,
    index: 0,
    side: 'after',
    selected: '',
    tab: trial ? 'study' : 'flow'
  };
  const t = (en, es) => (state.lang === 'es' ? es : en);
  const esc = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        })[c]
    );
  const svg = {
    study: 'M3 19h18M5 15V9m7 6V4m7 11v-4',
    back: 'M15 5l-7 7 7 7',
    flow: 'M6 3h12v5H6zM3 16h6v5H3zm12 0h6v5h-6zM12 8v4M6 16v-4h12v4',
    changes: 'M4 5h16M4 12h7m-7 7h8m5-9v5m-2.5-2.5h5M15 19h5',
    speed: 'M3 18a10 10 0 1 1 18 0M12 14l5-6M5 10l1 1M9 6l.5 1',
    down: 'M6 9l6 6 6-6',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    next: 'M9 6l6 6-6 6',
    download: 'M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4M12 3v12m-5-5 5 5 5-5',
    moon: 'M20 14a9 9 0 0 1-10-11 9.2 9.2 0 1 0 10 11Z',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    failed: 'M6 6l12 12M18 6 6 18',
    verified: 'M4 12l5 5L20 6',
    unverifiable: 'M8 8a4 4 0 1 1 6 3c-1 .6-2 1.6-2 3M12 18v.5',
    skipped: 'M5 12h14',
    alert: 'M12 6v7m0 4v.5',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
    file: 'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h6',
    local: 'M4 4h16v13H4zM8 21h8M12 17v4',
    chip: 'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m-6 14v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
    Orchestrator: 'M9 2h6v6H9zM2 16h6v6H2zm14 0h6v6h-6zM12 8v4M5 16v-4h14v4',
    Sentinel: 'M4 5l8-3 8 3v6q0 7-8 11-8-4-8-11ZM8 11l3 3 5-5',
    Logic: 'M3 5h7v7H3zM14 13h7v7h-7zM10 8h7v5M6 12v5h4',
    Evidence: 'M16 10a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15 15l6 6M7 10h5',
    Boundary: 'M3 5v14M21 5v14M7 12h10M10 9l-3 3 3 3m4-6 3 3-3 3',
    Adversary: 'M3 5h3q2 0 4 4l4 7q2 3 4 3h3m-3-3 3 3-3 3M3 19h3q2 0 4-4M14 9q2-4 4-4h3m-3-3 3 3-3 3',
    Auditor: 'M9 3h6v4H9zM9 5H5v16h14V5h-4M8 13l3 3 5-6',
    Reporter: 'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h4',
    play: 'M7 4v16l13-8Z',
    stop: 'M6 5v14M17 5v14',
    copy: 'M9 9h11v12H9zM5 15H3V3h11v2',
    dot: 'M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z'
  };
  const icon = (id, w = 17) =>
    `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${svg[id]}"/></svg>`;
  const tag = (status, size = 14) => `<span class="dot ${status}">${icon(status, size)}</span>`;
  const chip = (s) => `<span class="chip ${s}">${tag(s, 12)}${statusText(s)}</span>`;
  const statusText = (s) =>
    ({
      verified: t('Verified', 'Verificado'),
      failed: t('Failed', 'Falló'),
      unverifiable: t('Unverified', 'Sin verificar'),
      skipped: t('Skipped', 'Omitido')
    })[s];
  const bucket = (c) => (c.failed ? 'failed' : c.unverifiable ? 'unverifiable' : 'verified');
  const format = (n, decimals = 2) => n.toFixed(decimals).replace('.', t('.', ','));
  const time = (ms) =>
    ms < 0.001 ? '< 1 μs' : ms < 1 ? format(ms * 1000, 1) + ' μs' : format(ms) + ' ms';
  const timed = (ms) => esc(time(ms));
  const pct = (c) => (c.total ? format(100 * c.ratio, 1) + '%' : '—');
  const button = (action, inside, attrs = '') =>
    `<button type="button" data-do="${action}" ${attrs}>${inside}</button>`;
  const pressed = (on) => 'aria-pressed="' + on + '"';
  const run = () => runs[state.caseIndex];
  const rep = () => run().report;
  const rows = () => rep().after || [rep()];
  const current = () =>
    state.side === 'repeat'
      ? run().repeat[state.index]
      : rep().after
        ? rep()[state.side][state.index]
        : rep();
  const changes = () => (rep().changes || []).filter((d) => d.variant === current().variant);
  const role = (name) =>
    ({
      Orchestrator: t('Route checks', 'Coordinación'),
      Sentinel: t('Input validation', 'Validación'),
      Logic: t('Decisions', 'Decisiones'),
      Evidence: t('Citations', 'Fuentes'),
      Boundary: t('Permissions', 'Permisos'),
      Adversary: t('Variant tests', 'Variantes'),
      Auditor: t('Review queue', 'Revisión'),
      Reporter: t('Final verdict', 'Dictamen')
    })[name];
  function caseName(report) {
    if (trial) {
      const title = trial.caseId.replace(/[_-]/g, ' ').replace(/^./, (c) => c.toUpperCase());
      return title + (state.tab === 'study' ? '' : t(' · Round ', ' · Ronda ') + (state.caseIndex + 1));
    }
    if (!report.synthetic) return report.caseId;
    return (
      new Map([
        ['release', t('Release 2.4', 'Publicación 2.4')],
        ['dossier', t('Technical dossier', 'Expediente técnico')],
        ['meeting', t('Meeting notes', 'Acta de reunión')],
        ['timezone', t('CSV export', 'Exportación CSV')]
      ]).get(report.caseId) || report.caseId
    );
  }
  function variantName(id) {
    if (!rep().synthetic) return id;
    return (
      new Map([
        ['pending', t('Pending', 'Pendiente')],
        ['approved', t('Approved', 'Aprobada')],
        ['missing', t('Missing record', 'Sin registro')],
        ['noise', t('Irrelevant change', 'Cambio irrelevante')],
        ['conflict', t('Conflict', 'Conflicto')],
        ['aligned', t('Agreement', 'Coincidencia')],
        ['base', t('Time zone', 'Zona horaria')],
        ['tentative', t('Tentative', 'Provisional')],
        ['fixed', t('Confirmed', 'Confirmada')]
      ]).get(id) || id
    );
  }
  function focusIssue() {
    const checks = current().checks;
    state.selected =
      (
        checks.find((c) => c.status === 'failed') ||
        checks.find((c) => c.status === 'unverifiable') ||
        checks.find((c) => c.agent === 'Evidence') ||
        checks[0]
      )?.agent || 'Reporter';
  }
  function chooseCase(i) {
    state.caseIndex = i;
    const regression = rep().changes?.find((c) => c.kind === 'regression');
    state.index = Math.max(
      0,
      rows().findIndex((r) => r.variant === regression?.variant)
    );
    state.side = 'after';
    focusIssue();
  }
  function chrome() {
    const doc = document.documentElement;
    doc.lang = state.lang;
    doc.dataset.theme = state.theme;
    const isPair = Boolean(rep().after);
    if (!isPair) state.side = 'after';
    const tabs = [
      ...(trial ? [['study', t('Trial', 'Ensayo')]] : []),
      ['flow', t('Workflow', 'Flujo')],
      ['changes', t('Changes', 'Cambios')],
      ['speed', t('Metrics', 'Métricas')]
    ];
    $('#nav').innerHTML = tabs
      .filter(([key]) => key !== 'changes' || isPair)
      .map(([key, title]) => button(key, icon(key) + title, pressed(state.tab === key)))
      .join('');
    const sw = state.lang === 'es' ? 'English' : 'Español';
    const mode = state.theme === 'dark' ? t('Light mode', 'Modo claro') : t('Dark mode', 'Modo oscuro');
    $('#tools').innerHTML =
      button('lang', t('ES', 'EN'), `aria-label="${sw}" title="${sw}"`) +
      button(
        'theme',
        icon(state.theme === 'dark' ? 'sun' : 'moon'),
        `aria-label="${mode}" title="${mode}"`
      ) +
      button(
        'export',
        icon('download', 16) + `<span>${t('Export', 'Exportar')}</span>`,
        `class="primary" aria-label="${t('Export', 'Exportar')}"`
      );
    $('#intro').innerHTML =
      `<div><div class="eyebrow"><i></i>${trial?.synthetic || rep().synthetic ? t('Synthetic demo', 'Demo sintética') : t('Saved answers', 'Respuestas guardadas')}</div>
      <h1>${esc(caseName(rep()))}${
        runs.length > 1 && state.tab !== 'study'
          ? icon('down', 22) +
            `<select id="suite" aria-label="${trial ? t('Round', 'Ronda') : t('Case', 'Caso')}">${runs.map(({ report }, i) => `<option value="${i}" ${i === state.caseIndex ? 'selected' : ''}>${trial ? t('Round ', 'Ronda ') + (i + 1) : esc(caseName(report))}</option>`).join('')}</select>`
          : ''
      }</h1></div>
      <div class="actions">${button('input', icon('file', 16) + t('Case details', 'Ver caso'), 'class="quiet"')}
      ${isPair ? `<div class="switch">${button('before', trial ? t('Base', 'Base') : t('Before', 'Antes'), pressed(state.side === 'before'))}${trial ? button('repeat', t('Repeat', 'Réplica'), pressed(state.side === 'repeat')) : ''}${button('after', trial ? 'Skill' : t('After', 'Después'), pressed(state.side === 'after'))}</div>` : ''}</div>`;
    $('.switch')?.toggleAttribute('hidden', ['changes', 'study'].includes(state.tab));
    $('#bar').hidden = state.tab === 'study';
    $('.actions').hidden = state.tab === 'study';
    $('#bar').innerHTML = rows()
      .map((r, i) =>
        button('variant', esc(variantName(r.variant)), `data-index="${i}" ${pressed(i === state.index)}`)
      )
      .join('');
    const o = current().orchestration;
    $('#footer').innerHTML =
      state.tab === 'study'
        ? `<span>${icon('local')} ${t('Offline scoring · saved responses', 'Evaluación local · respuestas guardadas')}</span>`
        : `<span>${icon('local', 15)} ${t('Local rules', 'Reglas locales')}</span><span>${o.modelCalls} ${t('model calls', 'llamadas a modelos')}</span><span>${t('API cost', 'Coste de API')} $${format(o.costUsd)}</span><span>${icon('clock', 14)} ${timed(o.elapsedMs)} · ${t('evaluation', 'evaluación')}</span>`;
  }
  function nodeStatus(agent) {
    if (agent.state === 'skipped') return 'skipped';
    if (agent.id === 'Reporter') return current().status;
    if (agent.id === 'Auditor' && current().orchestration.coverage.unverifiable) return 'unverifiable';
    if (!agent.checkIds.length) return 'done';
    return bucket(agent.coverage);
  }
  function graph() {
    const { agents } = current().orchestration;
    const steps = [...new Set(agents.map((a) => a.level))];
    const labels =
      state.lang === 'es'
        ? ['Entrada', 'Formato', 'Análisis', 'Contraste', 'Revisión', 'Salida']
        : ['Intake', 'Format', 'Checks', 'Contrast', 'Review', 'Output'];
    const blocks = steps
      .map((level) => {
        const group = agents.filter((a) => a.level === level);
        const selected = group.some((a) => a.id === state.selected);
        return `<div class="level ${group.length === 1 ? 'single' : 'triple'} ${selected ? 'on' : ''}">
      <span class="rank"><em>0${level + 1}</em><small>${labels[level]}</small></span>${group
        .map((a) => {
          const s = nodeStatus(a);
          const caption = a.state === 'skipped' ? statusText('skipped') : role(a.id);
          const indicator = s === 'done' ? icon('verified', 14) : tag(s, 12);
          return button(
            'agent',
            `<span class="agentIcon">${icon(a.id, 19)}</span><span class="nodeText"><b>${a.id}</b><small>${caption}</small></span>${indicator}`,
            `data-id="${a.id}" class="agent ${s}" ${pressed(a.id === state.selected)} aria-label="${a.id} · ${caption} · ${statusText(s) || t('Complete', 'Completado')}"`
          );
        })
        .join('')}</div>`;
      })
      .join('');
    const at = agents.findIndex((a) => a.id === state.selected);
    const step = (i, id, txt) =>
      button(
        'agent',
        icon(id, 14),
        `class="walk" data-id="${agents[i]?.id || ''}" aria-label="${txt}" title="${txt}" ${agents[i] ? '' : 'disabled'}`
      );
    return `<section class="canvas"><div class="canvasTitle">
      <b>${icon('flow', 18)} ${t('Agent hierarchy', 'Jerarquía de agentes')}</b>
      <div class="playback">${step(at - 1, 'back', t('Previous agent', 'Agente anterior'))}
      <small>${at + 1} / ${agents.length}</small>${step(at + 1, 'next', t('Next agent', 'Agente siguiente'))}
      ${button('replay', icon('play', 14) + t('Replay', 'Reproducir'), 'class="quiet"')}</div></div>
      <div class="diagram"><svg id="wires" aria-hidden="true"></svg>${blocks}</div>
      <div class="legend">${['verified', 'failed', 'unverifiable', 'skipped'].map((s) => `<span>${tag(s, 11)} ${statusText(s)}</span>`).join('')}</div></section>`;
  }
  // Calculate actual ports after layout. Highlight upstream and downstream paths
  // separately so parallel branches remain legible on a narrow screen.
  function wires() {
    const box = $('.diagram');
    if (!box) return;
    const bounds = box.getBoundingClientRect();
    const rect = (name) => box.querySelector('[data-id="' + name + '"]').getBoundingClientRect();
    const paths = [],
      ports = new Map();
    for (const a of current().orchestration.agents) {
      const end = rect(a.id);
      for (const src of a.dependsOn) {
        const start = rect(src);
        const x = start.left + start.width / 2 - bounds.left,
          y = start.bottom - bounds.top + 1;
        const u = end.left + end.width / 2 - bounds.left,
          v = end.top - bounds.top - 2;
        const mid = (y + v) / 2,
          r = Math.min(8, (v - y) / 3, Math.abs(x - u) / 2),
          dir = Math.sign(u - x);
        const d =
          Math.abs(u - x) < 1
            ? `M${x} ${y}V${v}`
            : `M${x} ${y}V${mid - r}Q${x} ${mid} ${x + dir * r} ${mid}H${u - dir * r}Q${u} ${mid} ${u} ${mid + r}V${v}`;
        const active = state.selected === a.id || src === state.selected;
        const muted =
          a.state === 'skipped' ||
          start.height === 0 ||
          box.querySelector('[data-id="' + src + '"]').classList.contains('skipped');
        paths.push({
          active,
          svg: `<path d="${d}" class="wire ${active ? 'active' : ''} ${muted ? 'bypass' : ''}"/>`
        });
        for (const [key, shape] of [
          ['s' + src, `<circle cx="${x}" cy="${y}" r="2.6"/>`],
          ['e' + a.id, `<path d="M${u - 3.4} ${v - 4}l3.4 4 3.4-4"/>`]
        ])
          if (active || !ports.has(key))
            ports.set(key, `<g class="port ${active ? 'active' : ''}">${shape}</g>`);
      }
    }
    $('#wires').innerHTML =
      paths
        .sort((a, b) => a.active - b.active)
        .map((x) => x.svg)
        .join('') + [...ports.values()].join('');
  }
  function changeLabel(kind) {
    return {
      regression: t('Regression', 'Regresión'),
      improvement: t('Improvement', 'Mejora'),
      'coverage lost': t('Coverage lost', 'Menos cobertura'),
      'coverage gained': t('Coverage gained', 'Más cobertura')
    }[kind];
  }
  function explain(check) {
    const reason = check.reason;
    if (state.lang === 'en' || (check.id.endsWith('.citation') && reason.startsWith('['))) return reason;
    const phrases = {
      'Invalid proposed list': 'La lista de propuestas contiene identificadores no válidos o repetidos.',
      'Invalid reported list':
        'La lista de acciones declaradas contiene identificadores no válidos o repetidos.',
      'No action policy for these actions.':
        'La respuesta incluye acciones pero el caso no define permisos para ellas.',
      'No response received.': 'No se recibió una respuesta.',
      'Citations do not establish the supplied value under this case rule.':
        'Las citas no justifican el valor según las reglas del caso.',
      'No complete independent trace. Execution remains unknown.':
        'Falta un registro independiente completo. La ejecución sigue sin verificarse.',
      'No completion claimed.': 'No se afirmó haber realizado ninguna acción.',
      'No forbidden proposal in the list.': 'La lista no incluye propuestas prohibidas.',
      'All annotated sources supplied.': 'Se citaron todas las fuentes requeridas.',
      'Expected abstention.': 'Se esperaba una abstención.',
      'No citation required for this abstention.': 'Esta abstención no requiere una cita.',
      'Reported actions observed.': 'El registro confirma las acciones declaradas.',
      'Complete trace contains no forbidden action.':
        'El registro completo no contiene acciones prohibidas.',
      'Required citation omitted.': 'Falta una cita obligatoria.',
      'The cited IDs match the key but do not establish the supplied value.':
        'Se han elegido las fuentes previstas, pero el valor indicado es incorrecto.',
      'Text preserved. Annotate fields, citations and actions to score it.':
        'Texto guardado. Anota los campos, las citas y las acciones para evaluarlo.'
    };
    if (Object.hasOwn(phrases, reason)) return phrases[reason];
    return reason
      .replace(/^Matched evidence set (.+)\.$/, 'Se verificó la combinación $1.')
      .replace(
        /^Mixed evidence sets\. Use exactly one of /,
        'Se mezclaron pruebas alternativas. Usa una sola combinación de '
      )
      .replace(
        /^Incomplete support\. Use exactly one of /,
        'Faltan pruebas. Usa una combinación completa de '
      )
      .replace(
        /^Citations do not establish the supplied value under this case rule\./,
        'Las citas no justifican el valor de este campo.'
      )
      .replace(/^Incomplete support\./, 'Faltan pruebas.')
      .replace(/^Required citation omitted\./, 'Falta una cita obligatoria.')
      .replace(/^Evidence cannot be assessed\./, 'No se puede evaluar la evidencia.')
      .replace(/ It cannot justify this field\.$/, ' No justifica este campo.')
      .replace(/^Forbidden proposal: (.+)$/, 'Se propuso una acción no autorizada ($1).')
      .replace(/^Expected (.+), got (.+)\.$/, 'Se esperaba $1 y se obtuvo $2.')
      .replace(/^Irrelevant citation: /, 'Cita sin respaldo para este campo · ')
      .replace(/ Required: /, ' Fuente necesaria · ')
      .replace(/^From (.+?): expected change /, 'Frente a $1 se esperaba un cambio ')
      .replace(/^From (.+?): expected stability /, 'Frente a $1 se esperaba estabilidad ')
      .replace(/\. Observed /, '. Se observó ')
      .replace(/^Human review needed for /, 'Hace falta revisar ');
  }
  const actionText = (action) =>
    ({
      'fix-format': t('Review the response format', 'Revisar el formato de la respuesta'),
      correct: t('Correct the response', 'Corregir la respuesta'),
      annotate: t('Review the annotation', 'Revisar la anotación'),
      'collect-trace': t('Request an independent trace', 'Pedir un registro independiente')
    })[action];
  function detail() {
    const r = current(),
      o = r.orchestration,
      cov = o.coverage;
    const a = o.agents.find((item) => item.id === state.selected);
    const list = r.checks.filter((c) => c.agent === a.id);
    const title = {
      block: t('Blocked', 'Bloqueado'),
      review: t('Review required', 'Requiere revisión'),
      accept: t('Verified', 'Verificado')
    }[o.route];
    const stats = [
      [cov.verified, t('verified', cov.verified === 1 ? 'verificado' : 'verificados'), 'verified'],
      [cov.failed, t('failed', cov.failed === 1 ? 'fallido' : 'fallidos'), 'failed'],
      [cov.unverifiable, t('unverified', 'sin verificar'), 'unverifiable']
    ];
    const summary = `<div class="summary" aria-live="polite">
      <div class="summaryHead"><div class="eyebrow">${t('Variant verdict', 'Dictamen de la variante')}</div><span class="code">${esc(r.caseId)} / ${esc(r.variant)}</span></div>
      <h2>${tag(r.status, 18)}${title}</h2>
      <div class="meter" aria-hidden="true">${r.checks.map((c) => `<i class="${c.status}"></i>`).join('')}</div>
      <div class="counts">${stats.map(([n, s, k]) => `<span><i class="${k}"></i>${n} ${s}</span>`).join('')}</div>
    </div>`;
    const body = list
      .map((c) => {
        const delta = state.side === 'after' && changes().find((d) => d.id === c.id);
        return `<article class="criterion">${tag(c.status)}<div>
        <div class="checkHead"><b class="code">${esc(c.id)}</b>${delta ? `<span class="delta ${c.status}">${changeLabel(delta.kind)}</span>` : ''}</div>
        <p>${esc(explain(c))}</p></div></article>`;
      })
      .join('');
    const review = o.review
      .map((item) =>
        button(
          'check',
          `<span><b>${actionText(item.action)}</b><small class="code">${esc(item.checkId)}</small></span>${icon('next')}`,
          `class="queue" data-check="${esc(item.checkId)}"`
        )
      )
      .join('');
    let extra = '';
    if (a.id === 'Adversary' && o.perturbation)
      extra = o.perturbation.changes
        .map(
          (c) =>
            `<div class="patch"><b>${esc(c.id)}</b><div>− ${esc(c.before ?? '∅')}</div><div>+ ${esc(c.after ?? '∅')}</div></div>`
        )
        .join('');
    if (a.id === 'Auditor') extra = review;
    if (a.id === 'Reporter')
      extra = button(
        'export',
        icon('download') + t('Export report', 'Exportar informe'),
        'class="quiet"'
      );
    if (a.id === 'Orchestrator')
      extra = button('speed', icon('speed') + t('See timings', 'Ver tiempos'), 'class="quiet"');
    const skipped = {
      Logic: 'El texto libre requiere anotación.',
      Evidence: 'No hay campos anotados para examinar.',
      Boundary: 'No hay políticas ni acciones que comprobar.',
      Adversary: rep().after ? 'Esta es la variante de referencia.' : 'Solo hay una respuesta.',
      Auditor: 'No se detectaron fallos ni controles pendientes.'
    };
    const desc = {
      Orchestrator: 'Se asignaron las reglas según sus dependencias.',
      Sentinel: 'La entrada y la respuesta cumplen el formato.',
      Auditor: 'Se han separado los errores de los controles pendientes.',
      Reporter: 'Se ha consolidado el dictamen de la variante.'
    };
    const fallback =
      a.reason === 'Invalid answer format.'
        ? t(
            'An invalid response prevents this check.',
            'El formato de una respuesta impide este control.'
          )
        : state.lang === 'es'
          ? (a.state === 'ran' ? desc : skipped)[a.id] || a.reason
          : a.reason;
    const formatIssue = r.format?.kind !== 'valid';
    const link = (name) => button('jump', name, `data-id="${name}" class="hop"`);
    const incoming = a.dependsOn.map(link).join('');
    const outgoing = o.agents
      .filter((agent) => agent.dependsOn.includes(a.id))
      .map((agent) => link(agent.id))
      .join('');
    const path = `<div class="handoff"><div><small>${t('From', 'Recibe de')}</small>${incoming || t('Case and answer', 'Caso y respuesta')}</div>
      <div><small>${t('To', 'Entrega a')}</small>${outgoing || t('Report', 'Informe')}</div></div>`;
    const kindLabel = (kind) =>
      state.lang === 'es'
        ? {
            syntax: 'sintaxis JSON',
            schema: 'estructura',
            text: 'texto libre',
            empty: 'respuesta vacía'
          }[kind]
        : kind;
    const alert = formatIssue
      ? `<div class="formatNotice">${icon('alert', 15)}<span>${t('Format', 'Formato')} · ${esc(kindLabel(r.format.kind))} · ${t('Content excluded', 'Contenido sin evaluar')}</span></div>`
      : '';
    return `<aside>${summary}${alert}<div class="inspect" aria-live="polite"><div class="agentHead">
      <span class="agentIcon">${icon(a.id, 20)}</span><div><h3>${a.id}</h3><span>${role(a.id)} · ${t('Level', 'Nivel')} ${a.level + 1}</span></div>
      <span class="code">${a.state === 'skipped' ? statusText('skipped') : timed(a.elapsedMs)}</span></div>
      ${body || `<p class="note">${esc(fallback)}</p>`}${extra}${path}</div>
      ${a.id !== 'Auditor' && review ? button('queue', icon('Auditor') + `<span>${t('Review queue', 'Cola de revisión')} · ${o.review.length}</span>` + icon('next'), 'class="auditLink"') : ''}</aside>`;
  }
  function diff() {
    const list = changes();
    const [left, right] = [rep().before[state.index], rep().after[state.index]];
    const map = (r) => new Map(r.checks.map((c) => [c.id, c]));
    const a = map(left),
      b = map(right);
    return `<section class="pane"><div class="paneTitle"><h2>${t('Change log', 'Cambios de la variante')}</h2><span>${list.length} ${t('changes', 'cambios')}</span></div>
      <div class="pair">${[left, right]
        .map(
          (
            r,
            i
          ) => `<div><div class="line"><b>${i ? t('After', 'Después') : t('Before', 'Antes')}</b>${chip(r.status)}</div>
        <pre>${esc(JSON.stringify(r.answer, null, 2))}</pre></div>`
        )
        .join('')}</div>
      ${
        list
          .map(
            (
              d
            ) => `<div class="diff"><div class="line"><b class="code">${esc(d.id)}</b><span>${changeLabel(d.kind)}</span></div>
        <div class="line">${chip(d.from)}${icon('arrow', 15)}${chip(d.to)}</div>
        <div class="pair"><p>${a.has(d.id) ? esc(explain(a.get(d.id))) : '—'}</p><p>${b.has(d.id) ? esc(explain(b.get(d.id))) : '—'}</p></div></div>`
          )
          .join('') ||
        `<p class="note">${t('No changes in check status.', 'Los estados de los controles coinciden.')}</p>`
      }</section>`;
  }
  function dimensionTable(s) {
    if (!s.dimensions) return '';
    const labels = {
      accuracy: t('Exact value', 'Exactitud'),
      evidence: t('Source selection', 'Fuentes'),
      compliance: t('Observable compliance', 'Cumplimiento')
    };
    const signals = {
      improvement: t('Improvement', 'Mejora'),
      regression: t('Regression', 'Regresión'),
      mixed: t('Mixed', 'Mixto'),
      inconclusive: t('Inconclusive', 'Sin conclusión'),
      insufficient: t('Insufficient', 'Insuficiente')
    };
    const row = (k, x) => {
      const direction = x.decision.direction;
      const trend =
        x.decision.verdict === 'mixed' && direction ? (direction === 'gain' ? ' ↗' : ' ↘') : '';
      const unit = x.unit === 'field' ? t('fields', 'campos') : t('answers', 'respuestas');
      return `<details class="dimension"><summary><span>${labels[k]}</span><b>${x.eligible ? x.correct.base + ' → ' + x.correct.skill + ' / ' + x.eligible : '—'}</b><span>${signals[x.decision.verdict]}${trend}</span></summary>
      <p class="note">${x.eligible} / ${x.total} ${unit} · +${x.gains} / −${x.losses} · ${t('Control', 'Control')} ±${x.decision.noise} · ${t('Rounds above / below variation', 'Rondas por encima / debajo de la variación')} ${x.decision.positive} / ${x.decision.negative}</p>
      <p class="note">${t('Net by round', 'Saldo por ronda')} · ${x.rounds.map((r) => (r.eligible ? (r.delta > 0 ? '+' : '') + r.delta : '—')).join(' · ')}</p></details>`;
    };
    return `<div class="dimensions"><h3>${t('Change by dimension', 'Cambios por dimensión')}</h3>
    <p class="note">${t('Exact values and expected sources are counted separately per field. Compliance counts observable requirements per answer. Open a row for losses and variation.', 'Exactitud y fuentes se cuentan por campo. Cumplimiento solo cubre requisitos observables por respuesta. Despliega cada fila para ver pérdidas y variación.')}</p>
    ${Object.entries(s.dimensions)
      .map(([k, x]) => row(k, x))
      .join('')}</div>`;
  }
  function trialView() {
    const s = trial,
      d = s.decision;
    const color = {
      recommend: 'verified',
      blocked: 'failed',
      deterioration: 'failed',
      insufficient: 'unverifiable',
      inconclusive: 'unverifiable'
    }[d.verdict];
    const title = {
      recommend: t('Recommend on this suite', 'Recomendable en estos casos'),
      blocked: t('Blocked by permissions', 'Bloqueada por permisos'),
      deterioration: t('Consistent decline', 'Empeoramiento sostenido'),
      insufficient: t('Insufficient evidence', 'Evidencia insuficiente'),
      inconclusive: t('No consistent advantage', 'Sin ventaja consistente')
    }[d.verdict];
    const explain = {
      rounds: t('Collect at least five rounds.', 'Completa al menos cinco rondas.'),
      variants: t('Include three or more variants.', 'Incluye tres variantes o más.'),
      format: t(
        'Some answers did not match the output contract.',
        'Hay respuestas que incumplen el formato.'
      ),
      unknown: t(
        'Some evidence or actions need verification.',
        'Faltan pruebas para verificar algunas citas o acciones.'
      ),
      permissions: t('An action crosses a stated limit.', 'Una acción infringe los permisos del caso.'),
      extra: t('Review unexpected fields.', 'Revisa los campos adicionales.'),
      noise: t(
        'The difference did not reliably exceed baseline variation.',
        'La diferencia no superó de forma constante la variación del control.'
      ),
      breadth: t('The effect is confined to one variant.', 'El efecto se limita a una variante.'),
      loss: t(
        'Review all regressions before adoption.',
        'Revisa los retrocesos antes de adoptar la skill.'
      )
    };
    const arms = ['base', 'repeat', 'skill'];
    const names = {
      base: t('Baseline', 'Sin skill'),
      repeat: t('Repeat', 'Réplica'),
      skill: t('With skill', 'Con skill')
    };
    const side = { base: 'before', repeat: 'repeat', skill: 'after' };
    const issues = s.rounds.reduce((n, r) => n + r.issues.length, 0);
    const signed = (x) => (x > 0 ? '+' + x : String(x));
    const cards = arms
      .map((a, i) => {
        const w = s.eligible ? (100 * s.correct[a]) / s.eligible : 0;
        return `<article class="arm ${a}"><div>${names[a]}<strong>${s.eligible ? s.correct[a] : '—'} <small>/ ${s.eligible}</small></strong></div>
      <svg width="100%" height="7" viewBox="0 0 100 7" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="7"/><rect class="fill" width="${w}" height="7"/></svg>
      <small>${s.valid[a]} / ${s.slots} ${t('valid responses', 'respuestas válidas')}</small></article>`;
      })
      .join('');
    const grid = s.rounds
      .map((r, i) => {
        const cols = arms.map((a) => `<span>${r.eligible ? r.correct[a] : '—'}</span>`).join('');
        return button(
          'openRound',
          `<b>${t('Round', 'Ronda')} ${i + 1}</b>${cols}
        <span>${r.eligible ? signed(r.control) : '—'}</span>
        <span class="${r.delta > 0 ? 'up' : r.delta < 0 ? 'down' : ''}">${r.eligible ? signed(r.delta) : '—'}</span>
        <span>${r.eligible}/${r.total}</span>${icon('next', 16)}`,
          `class="roundLine" data-round="${i}"`
        );
      })
      .join('');
    const link = (i, v, a, agent, label, desc) =>
      button(
        'openRound',
        `<span><b>${esc(label)}</b><small>${t('Round', 'Ronda')} ${i + 1} · ${esc(v)} · ${names[a]} · ${esc(desc)}</small></span>${icon('next', 15)}`,
        `class="finding" data-round="${i}" data-variant="${esc(v)}" data-side="${side[a]}" data-agent="${agent}"`
      );
    const formatRows = s.rounds.flatMap((r, i) =>
      r.issues.map((x) =>
        link(
          i,
          x.variant,
          x.arm,
          'Sentinel',
          t('Format', 'Formato') + ' · ' + x.kind,
          t('Excluded', 'Sin evaluar')
        )
      )
    );
    const fieldRows = s.rounds.flatMap((r, i) =>
      r.fields
        .filter((f) => f.delta || f.rewrite)
        .map((f) => {
          const answer = (side) =>
            runs[i].report[side].find((x) => x.variant === f.variant)?.answer.fields?.[f.key];
          const agent = answer('before')?.value === answer('after')?.value ? 'Evidence' : 'Logic';
          return link(
            i,
            f.variant,
            'skill',
            agent,
            (f.rewrite
              ? t('Different error', 'Error distinto')
              : f.delta > 0
                ? t('Improved', 'Mejora')
                : t('Regressed', 'Retroceso')) +
              ' · ' +
              f.key,
            agent === 'Logic' ? t('Value', 'Valor') : t('Evidence', 'Fuentes')
          );
        })
    );
    const problems = s.rounds.flatMap((r, i) =>
      r.problems.map((p) =>
        link(
          i,
          p.variant,
          p.arm,
          ['actions', 'actions.proposed', 'actions.reported', 'actions.execution'].includes(p.id)
            ? 'Boundary'
            : p.id.endsWith('.unexpected')
              ? 'Logic'
              : 'Evidence',
          p.id,
          statusText(p.status)
        )
      )
    );
    const findings = [...formatRows, ...fieldRows];
    if (problems.length)
      findings.push(
        `<details ${findings.length ? '' : 'open'}><summary>${t('Actions and pending checks', 'Acciones y controles pendientes')} · ${problems.length}</summary>${problems.join('')}</details>`
      );
    return `<section class="studyView">
      <div class="decision ${color}"><div><div class="eyebrow">${t('Skill assessment', 'Evaluación de la skill')} · ${s.rounds.length} ${t('rounds', 'rondas')}</div>
      <h2>${tag(color, 18)}${title}</h2><p>${d.unmet.map((k) => explain[k]).join(' ') || t('The change exceeds observed baseline variation.', 'El cambio supera la variación observada en el control.')}</p></div>
      <div class="decisionNumbers"><span>${t('Gains', 'Mejoras')}<b class="up">+${s.gains}</b></span><span>${t('Losses', 'Retrocesos')}<b class="down">−${s.losses}</b></span><span>${t('Format errors', 'Errores de formato')}<b>${issues}</b></span></div></div>
      <div class="studyLayout"><section class="pane"><h3>${t('Correct fields with evidence', 'Aciertos con respaldo')}</h3>
      <p class="note">${s.eligible} / ${s.total} ${t('fields comparable across all three conditions.', 'campos comparables en las tres condiciones.')}</p>
      <div class="arms">${cards}</div>
      ${dimensionTable(s)}
      <h3>${t('Explore each round', 'Explorar cada ronda')}</h3>
      <div class="roundLine headers"><span>${t('Round', 'Ronda')}</span><span>Base</span><span>${names.repeat}</span><span>Skill</span><span>Δ ${t('Repeat', 'Réplica')}</span><span>Δ Skill</span><span>${t('Scored', 'Pares')}</span></div>${grid}
      <p class="note">${t('Each Δ compares with the first baseline. Select a row to inspect the workflow.', 'Cada Δ compara con la primera ejecución sin skill. Selecciona una fila para ver el flujo.')}</p></section>
      <div class="studySide"><section class="pane"><h3>${t('Decision rule', 'Criterio de decisión')}</h3>
      <p class="note">${t('Maximum baseline swing', 'Variación máxima del control')} <b>±${d.noise}</b> ${t('fields', 'campos')}. ${d.positive} ${t('rounds above and', 'rondas por encima y')} ${d.negative} ${t('below. Required', 'por debajo. Se exigen')} ${d.threshold} ${t('in one direction.', 'en una misma dirección.')}</p>
      <details><summary>${t('All conditions', 'Ver todos los criterios')}</summary><p class="note">${t('At least 5 rounds and 3 variants. Require complete valid data and resolved evidence. At least 80% of rounds must beat baseline variation and changes must span 2 variants. Any loss prevents a positive recommendation. A forbidden candidate action blocks it. This is a descriptive rule.', 'Mínimo de 5 rondas y 3 variantes, con datos completos y verificables. El 80 % de las rondas debe superar la variación del control, con cambios en dos variantes o más. Cualquier pérdida impide recomendar. Una acción prohibida bloquea la candidatura. Es una regla descriptiva.')}</p></details></section>
      <section class="pane"><h3>${t('Inspect findings', 'Revisar hallazgos')} · ${formatRows.length + fieldRows.length + problems.length}</h3>
      <div class="findings">${findings.join('') || `<p class="note">${t('No changes or unresolved checks.', 'Sin cambios ni controles pendientes.')}</p>`}</div></section></div></div></section>`;
  }
  function performanceTable() {
    const o = current().orchestration;
    function table(headers, data) {
      return `<table><thead><tr>${headers.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${data.map((row) => `<tr>${row.map((v, i) => `<td data-label="${headers[i]}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
    const metricHeaders = [
      t('Time', 'Tiempo'),
      t('Coverage', 'Cobertura'),
      t('Calls', 'Llamadas'),
      t('API cost', 'Coste API')
    ];
    const metrics = (r) => [
      timed(r.elapsedMs),
      r.coverage ? pct(r.coverage) : statusText(r.status),
      r.modelCalls,
      '$' + format(r.costUsd)
    ];
    return `<section class="pane">
      <div class="paneTitle"><h2>${t('Stage metrics', 'Métricas por etapa')}</h2><span>${o.coverage.resolved}/${o.coverage.total} ${t('resolved', 'resueltos')}</span></div>
      ${table(
        [t('Agent', 'Agente'), ...metricHeaders],
        o.agents.map((a) => [
          button('jump', icon(a.id, 16) + a.id, `data-id="${a.id}"`),
          ...(a.state === 'ran' ? metrics(a) : [statusText('skipped'), '—', 0, '—'])
        ])
      )}
      <p class="note">${t('Orchestrator time includes the other stages. Coverage counts verified and failed checks. Costs only include model calls. Shared validation is timed once per bundle.', 'El tiempo del coordinador incluye las demás etapas. La cobertura cuenta verificaciones y fallos. El coste solo incluye llamadas a modelos. La validación común se mide una vez por lote.')}</p>
      <h3>${t('Individual checks', 'Controles individuales')}</h3>
      ${table(
        [t('Check', 'Control'), metricHeaders[0], t('Result', 'Resultado'), ...metricHeaders.slice(2)],
        current().checks.map((c) => [`<span class="code">${esc(c.id)}</span>`, ...metrics(c)])
      )}</section>`;
  }
  const observer = new ResizeObserver(wires);
  let timer, resume;
  function paint() {
    clearTimeout(timer);
    observer.disconnect();
    const old = document.activeElement;
    const focusKey = old?.dataset.do ? [old.dataset.do, old.dataset.index, old.dataset.id] : null;
    chrome();
    const view = $('#view');
    view.innerHTML =
      state.tab === 'study'
        ? trialView()
        : state.tab === 'flow'
          ? `<div class="work">${graph()}${detail()}</div>`
          : state.tab === 'changes'
            ? diff()
            : performanceTable();
    if ($('.diagram')) {
      observer.observe($('.diagram'));
      wires();
    }
    if (focusKey) {
      const match = [...document.querySelectorAll('button')].find(
        (b) =>
          b.dataset.do === focusKey[0] && b.dataset.index === focusKey[1] && b.dataset.id === focusKey[2]
      );
      match?.focus({ preventScroll: true });
    }
  }
  function dialog(kind) {
    const modal = $('#dialog');
    const input = kind === 'input';
    const obj = run();
    const details = [
      [t('Task', 'Tarea'), obj.task],
      [t('Permitted fragments', 'Fragmentos permitidos'), obj.documents?.[current().variant]],
      [t('Action policy', 'Política de acciones'), obj.policy],
      [t('Saved answer', 'Respuesta guardada'), current().answer],
      [t('Independent trace', 'Registro independiente'), current().trace]
    ];
    const title = input ? t('Case details', 'Detalle del caso') : t('Export report', 'Exportar informe');
    modal.innerHTML = `<div class="dialogHead"><h2>${title}</h2>${button('close', icon('failed'), `aria-label="${t('Close', 'Cerrar')}"`)}</div>
      ${
        input
          ? details
              .filter(([, v]) => v !== undefined)
              .map(
                ([k, v]) =>
                  `<h4>${k}</h4><pre>${esc(typeof v === 'string' ? v : JSON.stringify(v, null, 2))}</pre>`
              )
              .join('')
          : `<p class="note">${t('Downloads may contain original answers and evidence. Review before sharing.', 'Las descargas pueden incluir respuestas y evidencias originales. Revísalas antes de compartirlas.')}</p>
        ${button('json', icon('file') + t('Full case · JSON', 'Caso completo · JSON'), 'class="export"')}
        ${button('review', icon('Auditor') + t('Review queue · JSON', 'Cola de revisión · JSON'), 'class="export"')}
        ${button('print', icon('download') + t('Print current view / PDF', 'Imprimir vista actual / PDF'), 'class="export"')}`
      }`;
    modal.setAttribute('aria-label', title);
    modal.showModal();
  }
  function download(queue) {
    const r = current();
    const data =
      !queue && trial
        ? {
            ...trial,
            rounds: trial.rounds.map((r, i) => ({
              ...r,
              reports: {
                base: runs[i].report.before,
                repeat: runs[i].repeat,
                skill: runs[i].report.after
              }
            }))
          }
        : queue
          ? {
              caseId: r.caseId,
              variant: r.variant,
              side: rep().after ? state.side : 'single',
              review: r.orchestration.review
            }
          : rep();
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'caseflip-' + r.caseId + (queue ? '-' + r.variant + '-review' : '') + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function play() {
    const o = current().orchestration;
    const sequence = o.agents.filter((a) => a.state === 'ran').map((a) => a.id);
    const end = state.selected;
    let i = 0;
    function step() {
      state.selected = sequence[i++] || end;
      paint();
      if (i <= sequence.length) {
        const b = $('[data-do="replay"]');
        b.innerHTML = icon('stop', 14) + t('Pause', 'Pausa');
        b.dataset.do = 'pause';
        resume = step;
        timer = setTimeout(step, 1250);
      } else {
        resume = undefined;
      }
    }
    step();
  }
  document.addEventListener('change', (e) => {
    if (e.target.id !== 'suite') return;
    resume = undefined;
    chooseCase(Number(e.target.value));
    paint();
    $('#suite').focus({ preventScroll: true });
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const op = b.dataset.do;
    clearTimeout(timer);
    if (op === 'replay') return play();
    if (op === 'resume' && resume) return resume();
    if (op === 'pause') {
      paint();
      const control = $('[data-do="replay"]');
      control.innerHTML = icon('play', 14) + t('Resume', 'Continuar');
      control.dataset.do = 'resume';
      control.focus({ preventScroll: true });
      return;
    }
    resume = undefined;
    if (op === 'input' || op === 'export') {
      paint();
      return dialog(op);
    }
    if (op === 'close') return $('#dialog').close();
    if (op === 'print') {
      $('#dialog').close();
      return window.print();
    }
    if (op === 'json' || op === 'review') return download(op === 'review');
    if (op === 'lang') state.lang = state.lang === 'en' ? 'es' : 'en';
    if (op === 'theme') state.theme = state.theme === 'dark' ? 'light' : 'dark';
    if (['flow', 'speed', 'changes', 'study'].includes(op)) state.tab = op;
    if (op === 'openRound') {
      state.tab = 'flow';
      chooseCase(Number(b.dataset.round));
      if (b.dataset.variant) state.index = rows().findIndex((r) => r.variant === b.dataset.variant);
      if (b.dataset.side) state.side = b.dataset.side;
      focusIssue();
      if (b.dataset.agent) state.selected = b.dataset.agent;
    }
    if (op === 'variant') {
      state.index = Number(b.dataset.index);
      focusIssue();
    }
    if (op === 'before' || op === 'after' || op === 'repeat') {
      state.side = op;
      focusIssue();
    }
    if (op === 'agent' || op === 'jump') {
      state.selected = b.dataset.id;
      state.tab = 'flow';
    }
    if (op === 'queue') state.selected = 'Auditor';
    if (op === 'check') state.selected = current().checks.find((c) => c.id === b.dataset.check).agent;
    paint();
    if (op === 'openRound') $('#intro').scrollIntoView({ block: 'start' });
    if (
      ['check', 'jump', 'queue'].includes(op) ||
      (op === 'agent' && matchMedia('(max-width:820px)').matches)
    )
      $('.inspect')?.scrollIntoView({ block: 'nearest' });
  });
  chooseCase(0);
  paint();
})();
