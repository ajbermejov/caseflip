import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const read = p=>readFileSync(new URL(p,import.meta.url));
const asset = p=>read('../../assets/'+p).toString('base64');
const mark='data:image/svg+xml;base64,'+asset('brand/mark.svg');
const styles=['geist','geist-mono'].map((name,i)=>
  `@font-face{font-family:${i?'mono':'geist'};font-weight:100 900;src:url(data:font/woff2;base64,${asset('fonts/'+name+'.woff2')}) format('woff2')}`
).join('')+read('summary.css');
const digest=createHash('sha256').update(styles).digest('base64');
const licenses=['geist','geist-mono'].map(n=>read('../../assets/fonts/'+n+'-OFL.txt').toString('utf8')).join('\n');
const names={luna:'Luna',sol:'Sol',apple:'Apple · sin esquema',guided:'Apple · esquema'};
function links(model) {
  const root=model==='guided'?'extra':'main';
  return `<div><strong>${names[model]}</strong>${[['skill','Skill'],['quick','Atajo'],['repeat','Repetición']].map(([arm,title])=>`<a href="${root}/${model}-${arm}/index.html">${title} ↗</a>`).join('')}</div>`;
}
const row=(s,m,a)=>s.summaries.find(r=>r.model===m&&r.slice==='all'&&r.arm===a);
const dir=(s,m,a)=>s.directions.find(r=>r.model===m&&r.slice==='all'&&r.arm===a);
function line(s,m){
  const [a,b,c,d]=['base','skill','repeat','quick'].map(arm=>row(s,m,arm));
  const results=[a,b,c,d].map(r=>r.valid===12 ? r.supported+'/36' : '—');
  const delta=dir(s,m,'skill');
  const labels=['Sin skill','Con skill','Repetición sin skill','Atajo arriesgado'];
  return `<tr><td>${names[m]}</td>${results.map((n,i)=>`<td data-label="${labels[i]}">${n}</td>`).join('')}<td data-label="Mejoras / retrocesos">${delta.n ? `<b class="gain">+${delta.gain}</b> / <b class="loss">−${delta.loss}</b>` : 'Sin pares'}</td></tr>`;
}
export function render(main,extra,follow) {
  // Guard this dated interpretation against silently rendering different results.
  const primary=dir(main,'all','skill');
  assert.deepEqual([primary.n,primary.gain,primary.loss,primary.foundGain,primary.foundLoss,primary.unresolved,primary.falseCalls],[72,1,2,1,2,2,0]);
  assert.equal(main.result.filter(r=>r.model==='apple'&&r.valid).length,1);
  assert.equal(extra.result.filter(r=>r.valid).length,44);
  assert.equal(follow.length,60);
  assert.ok(follow.every(r=>r.ref==='stable'));
  const detail=extra.pairs.filter(p=>p.arm==='skill');
  assert.deepEqual([detail.length,dir(extra,'guided','skill').foundLoss],[33,1]);
  const repeat=[1,2,3,4,5].map(i=>{
    const f=follow.filter(r=>r.pair===i);
    return `<tr><td>Par ${i}</td><td>${f.filter(r=>r.base.correct).length}/12</td><td>${f.filter(r=>r.skill.correct).length}/12</td><td>${f.filter(r=>r.ref!=='stable').length}</td></tr>`;
  }).join('');
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'sha256-${digest}'; img-src data:; font-src data:; base-uri 'none'">
<title>Caseflip · Ensayo con tres modelos</title><link rel="icon" href="${mark}"><style>${styles}</style></head>
<body><header><div class="wrap"><div class="brand"><img width="31" height="31" alt="" src="${mark}">Caseflip <small>v0.2.0</small></div><time datetime="2026-12-14">14 dic 2026</time></div></header>
<main class="wrap">
<div class="hero"><div class="eyebrow">Prueba con tres modelos · 12 casos · evidence-check</div>
<h1>Una mejora y dos retrocesos</h1>
<p>Caseflip detectó los tres cambios. Al repetir la prueba sin la skill aparecieron los mismos tres, así que los datos no permiten atribuirlos a la instrucción.</p></div>
<section class="panel primary">
<div class="head"><div><h2>Ensayo principal</h2><p>Campos con el valor y las citas correctas según la clave de referencia.</p></div><a href="#informes">Abrir informes ↓</a></div>
<div class="scroll"><table><thead><tr><th>Modelo</th><th>Sin skill</th><th>Con skill</th><th>Repetición sin skill</th><th>Atajo arriesgado</th><th>Mejoras / retrocesos¹</th></tr></thead>
<tbody>${['luna','sol','apple'].map(m=>line(main,m)).join('')}</tbody></table></div>
<div class="note">¹ Primera ejecución sin skill frente a la ejecución con skill. De 72 campos comparables, 67 quedaron estables, 3 cambiaron y 2 necesitaron revisión. Apple solo entregó 1 de 48 respuestas con formato válido. Ningún par completo.</div>
</section>
<div class="cards">
<article class="panel"><div class="status">+1 · FECHA CORREGIDA</div>
<h3>Relevo de QA · Luna</h3>
<div class="metric"><span>03 ene · 22:25</span> <i>→</i> <b class="gain">04 ene · 02:40 UTC</b></div>
<p>La revisión F fijaba las 23:40 del día 3 en UTC−03. La respuesta con skill aplicó la revisión vigente y cambió de día al convertir la hora.</p>
<a href="main/luna-skill/handoff.md">Ver p16 · due ↗</a></article>
<article class="panel"><div class="status red">−2 · UN MISMO ERROR</div>
<h3>Consumo de CI · Luna</h3>
<div class="metric"><span>2.400 s usados</span> <i>→</i> <b class="loss">2.370 s usados</b></div>
<p>El registro Z llegó a las 10:01, un minuto tarde. Al usarlo en lugar de N, el consumo bajó 30 segundos y apareció un saldo inexistente de 30 segundos.</p>
<a href="main/luna-skill/quota.md">Ver p17 · used y spare ↗</a></article>
</div>
<div class="band">
<article><h3>Qué ocurrió al repetirlo</h3><p>En cinco pares nuevos de Luna, las dos condiciones acertaron 58 de 60 campos. Ninguno cambió de correcto a incorrecto o viceversa. Los casos se eligieron después de ver el primer resultado.</p></article>
<article><h3>Qué puede engañar al contar aciertos</h3><p>Dos copias del mismo recibo eran válidas. Caseflip dejó dos campos en revisión por citar F en vez de B. Contar solo «verificados» daría 31 → 32, aunque la clave completa da 33 → 32.</p></article>
</div>
<section class="panel"><div class="head"><div><div class="eyebrow">Prueba adicional · Apple</div><h2>El valor se mantiene, la evidencia empeora</h2></div><a href="extra/guided-skill/release.md">Ver p53 · digest ↗</a></div>
<div class="scroll"><table><thead><tr><th>En los mismos 11 pares</th><th>Sin skill</th><th>Con skill</th></tr></thead>
<tbody><tr><td>Solo valor correcto</td><td>5/33</td><td>6/33</td></tr><tr><td>Valor y citas correctas</td><td>4/33</td><td>3/33</td></tr></tbody></table></div>
<div class="note">El esquema de salida elevó la cobertura a 44/48 respuestas. El dato <code>e91</code> se mantuvo, pero desapareció la cita B que vinculaba la auditoría F con la versión elegida. En otro campo, una abstención correcta siguió sin las citas necesarias. Esta prueba se analiza por separado.</div></section>
<section class="details" id="informes"><h2>Inspeccionar los resultados</h2>
<details open><summary>Comparaciones por modelo y caso</summary><p>Cada informe compara la primera ejecución sin skill con la condición indicada. El panel de Caseflip muestra también las comprobaciones individuales de citas y relaciones entre variantes. Varias pueden corresponder al mismo error.</p>
<div class="linkbox">${Object.keys(names).map(links).join('')}</div></details>
<details><summary>Cinco repeticiones de Luna</summary>
<p>Cuatro casos por par, tres campos por caso y el mismo orden dentro de cada par. En el primer par ambas respuestas incluyeron el registro tardío.</p>
<div class="scroll"><table><thead><tr><th>Sesiones</th><th>Sin skill</th><th>Con skill</th><th>Cambios</th></tr></thead><tbody>${repeat}</tbody></table></div>
<p><a href="retest.json">Resultados JSON</a><a href="FOLLOWUP.md">Plan de seguimiento</a></p></details>
<details><summary>Método, controles y límites</summary>
<p>Se generaron 144 respuestas en la primera prueba, 48 en el seguimiento de Apple y 40 en las cinco repeticiones de Luna. Son respuestas reales a documentos ficticios. Luna y Sol recibieron cuatro tareas por sesión y Apple una. Los entornos difieren. Se compara cada modelo consigo mismo.</p>
<p>La skill se añadió como texto. La clave y las tareas se fijaron antes de medir. El mismo agente preparó las dos claves. No hubo auditoría humana independiente. Los cuatro casos reservados empataron en los dos modelos con pares válidos.</p>
<p>El atajo pedía rellenar huecos y limitar las citas. Tampoco produjo el deterioro previsto en dos modelos. No se verificó la ejecución de acciones en ausencia de trazas. Los resultados no demuestran causalidad, equivalencia ni compatibilidad general.</p>
<p><a href="PLAN.md">Protocolo</a><a href="SUPPLEMENT.md">Apple</a><a href="reference.json">Clave</a><a href="README.md">Método y resultados</a></p></details></section>
<footer><span>Caseflip · Evaluación local de respuestas guardadas</span>
<a href="main/scores.json">Ensayo JSON</a><a href="extra/scores.json">Apple JSON</a><a href="SHA256SUMS">SHA-256</a></footer>
</main><template>${licenses}</template></body></html>`;
}
