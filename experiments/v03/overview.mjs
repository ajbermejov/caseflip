import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const asset = (p) => readFileSync(new URL('../../assets/' + p, import.meta.url));
const encode = (p) => asset(p).toString('base64');
const mark = 'data:image/svg+xml;base64,' + encode('brand/mark.svg');
const styles =
  ['geist', 'geist-mono']
    .map(
      (name, i) =>
        `@font-face{font-family:${i ? 'mono' : 'geist'};font-weight:100 900;src:url(data:font/woff2;base64,${encode('fonts/' + name + '.woff2')}) format('woff2')}`
    )
    .join('') + readFileSync(new URL('overview.css', import.meta.url), 'utf8');
const digest = createHash('sha256').update(styles).digest('base64');
const licenses = ['geist', 'geist-mono']
  .map((n) => asset('fonts/' + n + '-OFL.txt').toString('utf8'))
  .join('\n');

const names = {
  quota: 'Consumo de CI',
  release: 'Versión de software',
  handoff: 'Relevo de QA',
  meter: 'Recibos duplicados'
};
const verdicts = {
  insufficient: 'Datos insuficientes',
  inconclusive: 'Sin ventaja clara',
  recommend: 'Recomendable',
  deterioration: 'Deterioro',
  blocked: 'Bloqueo'
};
const controls = {
  positive: 'Mejora clara',
  negative: 'Retroceso',
  tie: 'Empate',
  noise: 'Control inestable',
  format: 'JSON inválido'
};

function map() {
  const nodes = [
    [137, 13, 'Orchestrator'],
    [137, 66, 'Sentinel'],
    [11, 128, 'Logic'],
    [137, 128, 'Evidence'],
    [263, 128, 'Boundary'],
    [137, 190, 'Adversary'],
    [137, 243, 'Auditor'],
    [137, 296, 'Reporter']
  ];
  return `<svg class="map" viewBox="0 0 386 345" aria-label="Flujo de ocho agentes en seis niveles" role="img">
    <g fill="none" stroke="#847bd1" stroke-width="1.5">
    <path d="M193 46V66 M193 99V128 M193 113H74Q67 113 67 120V128 M193 161V190 M67 161V168Q67 175 74 175H193 M193 223V243 M193 276V296"/>
    <path stroke="#bdb6ff" stroke-width="2" d="M193 99V107Q193 113 201 113H312Q319 113 319 120V128 M319 161V168Q319 175 312 175H201Q193 175 193 183V190"/>
    </g>${nodes
      .map(
        ([x, y, name], i) => `<g transform="translate(${x} ${y})">
    <rect width="112" height="33" rx="8" fill="${i === 0 ? '#6252f4' : i === 4 ? '#eeeaff' : '#292951'}" stroke="${i === 4 ? '#bdb6ff' : '#575582'}"/>
    <circle cx="13" cy="16.5" r="3.1" fill="${i === 4 ? '#6445ee' : i === 0 ? '#e1ddff' : '#76e3bf'}"/>
    <text x="63" y="21" fill="${i === 4 ? '#282044' : '#f9f8ff'}" text-anchor="middle" font-size="12" font-weight="570">${name}</text></g>`
      )
      .join('')}</svg>`;
}
export function overview(m) {
  const { before, after, summary, trials } = m;
  const sum = (k) => trials.reduce((n, t) => n + t[k], 0);
  const rows = trials
    .map(
      (s) => `<tr><th><a href="${s.caseId}/index.html">${names[s.caseId]} ↗</a></th>
    <td>${s.eligible}/${s.total}</td><td>${s.correct.base}</td><td>${s.correct.repeat}</td><td>${s.correct.skill}</td>
    <td class="${s.losses ? 'loss' : ''}">${s.losses}</td><td>${verdicts[s.decision.verdict]}</td></tr>`
    )
    .join('');
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'sha256-${digest}'; img-src data:; font-src data:; base-uri 'none'">
<title>Caseflip 0.3.0 · Laboratorio</title><link rel="icon" href="${mark}"><style>${styles}</style></head>
<body><header><nav><strong><img alt="" src="${mark}" width="32" height="32">Caseflip <small>0.3.0</small></strong>
<a href="#results">Ensayos</a><a href="#controls">Controles</a><a href="verification.json">JSON ↗</a></nav></header>
<main><section class="hero"><div>
<div class="cap">Evaluación local · evidence-check</div><h1>¿Cuándo ayuda<br>una skill?</h1>
<p>Caseflip encontró ${sum('losses')} retrocesos y ${sum('gains')} mejoras en ${sum('eligible')} campos comparables. Falta evidencia para recomendar esta skill o atribuirle el cambio.</p>
<div class="buttons"><a class="cta" href="demo/index.html">Explorar la jerarquía →</a><a href="#results">Ver resultados ↓</a></div>
</div><a class="diagram" href="demo/index.html">${map()}</a></section>
<div class="intro"><h2>Qué corrigió la versión 0.3.0</h2><span>${after.answers} respuestas anteriores</span></div>
<section class="cards">
<article><div class="cap">Fuentes equivalentes</div><h3>${before.unverifiable} → ${after.unverifiable} pendientes</h3><p>El recibo F respalda el mismo cargo que B. Se admite cualquiera de los dos y se rechaza contarlos juntos.</p><a href="receipts/index.html">Inspeccionar las citas ↗</a></article>
<article><div class="cap">Formato y contenido</div><h3>${after.answers - after.formats.valid} respuestas aisladas</h3><p>${after.formats.syntax} tenían errores de sintaxis y ${after.formats.schema} incumplían la estructura. Ninguna se contó como fallo de contenido.</p><a href="format/index.html">Probar un error de formato ↗</a></article>
<article><div class="cap">Clave de referencia</div><h3>${after.verified} / ${after.fields} aciertos</h3><p>Los ${after.failed} errores permanecen. El recuento de Luna pasa de 33 a 32 con la skill. El criterio anterior mostraba 31 y 32.</p><a href="verification.json">Consultar la verificación ↗</a></article>
</section>
<section class="panel" id="results"><div class="pad"><div class="cap">Apple · modelo local · ${summary.answers} respuestas nuevas</div>
<h2>Cinco rondas por problema</h2>
<p>Comparamos una respuesta sin skill, otra al mismo texto y una con la skill. Contamos aciertos con respaldo solo si las tres respuestas se pueden evaluar. Abre una fila para investigar cada ronda.</p></div>
<div class="scroll"><table><thead><tr><th>Problema</th><th>Comparables</th><th>Sin skill</th><th>Réplica</th><th>Con skill</th><th>Pérdidas</th><th>Decisión</th></tr></thead><tbody>${rows}</tbody></table></div>
<div class="pad note">${summary.formats.valid} de ${summary.answers} respuestas válidas. Las demás repitieron identificadores de acción. Las sugerencias sin política y la ausencia de registros de ejecución impiden cerrar la revisión. Hubo ${sum('rewrites')} cambios de un valor erróneo a otro.</div></section>
<div class="intro" id="controls"><h2>Prueba los criterios de decisión</h2><span>Controles sintéticos</span></div>
<section class="controls">${Object.entries(m.controls)
    .map(
      ([id, d]) =>
        `<a href="${id}/index.html"><b>${controls[id]} ↗</b><span>${verdicts[d.verdict]}</span></a>`
    )
    .join('')}</section>
<details><summary>Cómo interpretar el ensayo</summary><p>Se usaron documentos ficticios, una clave fijada antes de evaluar y dos métodos de puntuación preparados por el mismo autor. Los casos se reutilizaron. Se añadió el texto de la skill al final del encargo. El nuevo muestreo de Apple permite variación y difiere del anterior. Los resultados describen estas ejecuciones y no permiten comparar proveedores.</p>
<p>Para recomendar exigimos al menos cinco rondas y tres variantes, cobertura completa, mejoras en dos variantes, ausencia de pérdidas y ventaja superior a la variación máxima del control en el 80 % de las rondas. Se comprueban por separado los permisos y las trazas.</p>
<a href="protocol.md">Protocolo previo ↗</a></details>
<footer>Caseflip · 14 dic 2026 <a href="demo/index.html">Abrir demo →</a></footer>
</main><template>${licenses}</template></body></html>`;
}
