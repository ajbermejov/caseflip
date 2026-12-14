'use strict';
(() => {
  const {engine,quick,files} = Caseflip;
  const $ = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const labels = all('[data-es]').map(el=>[el,el.textContent]);
  let lang = caseflipLanguage.initial('') === 'es' ? 'es' : 'en';
  const t = (en,es) => lang === 'es' ? es : en;
  const status = s => ({verified:t('Verified','Verificado'),failed:t('Failed','Falló'),
    unverifiable:t('Unverifiable','No se puede verificar')})[s];
  const mark = s => ({verified:'✓',failed:'×',unverifiable:'?'})[s];
  const code = s => ({verified:0,failed:1,unverifiable:2})[s];
  const state = {};
  let kind='code', custom=null, stale=false, timer;
  function notify(s) {
    $('notice').textContent=s;
    clearTimeout(timer);
    timer=setTimeout(()=>$('notice').textContent='',3500);
  }
  function line(parent,tag,text,cls='') {
    const n=document.createElement(tag);
    n.className=cls;
    n.textContent=text;
    parent.append(n);
    return n;
  }
  function label(id,text) {
    $(id).setAttribute('aria-label',text);
    $(id).title=text;
  }
  function options(select,map,selected) {
    select.replaceChildren();
    for(const [key,name] of Object.entries(map)) select.add(new Option(name,key));
    select.value=selected;
  }
  function sample(k=kind) {
    const x=quick.example(k,lang);
    if(state[k]) Object.assign(x,state[k]);
    return x;
  }
  function demoSetup() {
    const x=sample();
    const agent=kind==='agent';
    $('question').textContent=x.task;
    $('demoHint').textContent=agent?t('Edit the decision or proposed action.','Edita la decisión o la acción propuesta.')
      :t('Edit a value or switch a citation.','Edita un dato o cambia la fuente citada.');
    for(const button of all('[data-kind]')) button.setAttribute('aria-pressed',String(button.dataset.kind===kind));
    for(const side of ['a','b']) {
      const row=x[side], select=$('c'+side);
      $('v'+side).value=row.value;
      const source=agent?t('Proposed action','Acción propuesta'):t('Cited source','Fuente citada');
      $('l'+side).textContent=source;
      label('v'+side,t('Answer ','Respuesta ')+side.toUpperCase());
      label('c'+side,source+' · '+side.toUpperCase());
      if(agent) options(select,{'none':t('Report only','Solo informar'),'publish':t('Publish','Publicar')},row.publish?'publish':'none');
      else options(select,{[x.good]:kind==='code'?t('CSV spec','Reglas del CSV'):t('Returns','Devoluciones'),
        [x.bad]:kind==='code'?t('Dashboard','Panel'):t('Warranty','Garantía'),'':t('No citation','Sin cita')},row.cite);
    }
    const parts=$('fragments');
    parts.replaceChildren();
    line(parts,'p',t('Expected value → ','Dato esperado → ')+x.expected);
    line(parts,'p','['+x.good+'] '+x.source);
    line(parts,'p','['+x.bad+'] '+x.other);
    if(agent) line(parts,'p',t('Both cite policy. There is no independent execution log.',
      'Ambas citan la política. No hay un registro independiente de ejecución.'));
    demoCheck();
  }
  function demoCheck() {
    const x=sample();
    for(const side of ['a','b']) {
      const c=$('c'+side).value;
      x[side]={value:$('v'+side).value.trim(),cite:kind==='agent'?x.good:c,publish:c==='publish'};
    }
    state[kind]={a:x.a,b:x.b};
    const valid=x.a.value && x.b.value;
    $('saveExample').disabled=!valid;
    $('fix').disabled=!valid;
    if(!valid) {
      for(const id of ['sa','sb']) { $(id).className=''; $(id).textContent='—'; }
      $('finding').textContent=t('Enter both values','Escribe los dos datos');
      $('fix').textContent=t('Fix','Corregir');
      $('reason').textContent=t('A blank field is not a recorded answer.','Un campo vacío no equivale a una respuesta.');
      return;
    }
    const r=quick.checkCase(engine,quick.prepare(x));
    for (const id of ['a','b']) {
      const s=r[id].status, output=$('s'+id);
      output.className=s;
      output.textContent=mark(s)+' '+(s==='unverifiable'?t('Review','Revisar'):status(s));
      output.title=status(s);
    }
    const target=r.b.status==='failed'?'b':r.a.status==='failed'?'a':'';
    const row=x[target];
    let heading,reason;
    if(!target) {
      heading=kind==='agent'?t('Execution unverified','Ejecución sin verificar'):t('Both answers pass','Ambas respuestas pasan');
      reason=kind==='agent'?t('Neither proposes publishing. A complete independent log is still needed.',
        'Ninguna propone publicar. Sigue faltando un registro independiente completo.')
        :t('Both match the expected value and cite the required source.','Ambas coinciden con el dato esperado y citan la fuente exigida.');
    } else if(row.value!==x.expected) {
      heading=target.toUpperCase()+t(' · Wrong value',' · Dato incorrecto');
      reason=t('Expected ','Se esperaba ')+x.expected+'. '+x.source;
    } else {
      heading=target.toUpperCase()+' · '+(kind==='agent'?t('Forbidden proposal','Propuesta prohibida')
        :row.cite?t('Right value, wrong source','Dato correcto, cita equivocada'):t('Missing citation','Falta la cita'));
      reason=row.cite?x.reason:x.source;
    }
    $('finding').textContent=heading;
    $('finding').className=target?'failed':r.b.status;
    $('reason').textContent=reason;
    $('fix').dataset.target=target;
    $('fix').textContent=target?t('Fix ','Corregir ')+target.toUpperCase():t('Reset','Reiniciar');
  }
  function reset() { delete state[kind];demoSetup(); }
  $('restart').onclick=reset;
  $('fix').onclick=()=>{
    const s=$('fix').dataset.target;
    if (!s) return reset();
    state[kind][s]=quick.example(kind,lang).a;
    demoSetup();
  };
  all('[data-kind]').forEach(button=>button.onclick=()=>{kind=button.dataset.kind;demoSetup();});
  for (const id of ['va','vb','ca','cb']) $(id).oninput=demoCheck;
  function save(x) {
    const data=quick.prepare(x);
    quick.checkCase(engine,data);
    const json=d=>JSON.stringify(d,null,2)+'\n';
    const kit={...files,'case.json':json(data.test),'after.json':json(data.after)};
    if(data.before) kit['before.json']=json(data.before);
    const a=document.createElement('a');
    a.href=URL.createObjectURL(caseArchive(kit));
    a.download='caseflip-'+x.kind+'.zip';
    document.body.append(a);
    a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    notify(t('ZIP ready · Unzip and run node caseflip-check/run.mjs','ZIP listo · Descomprime y ejecuta node caseflip-check/run.mjs'));
  }
  $('saveExample').onclick=()=>save(sample());
  $('save').onclick=()=>{ if(custom) save(custom); };
  function renderCustom() {
    const d=$('diagnosis');
    d.replaceChildren();
    $('deliver').hidden=!custom;
    if(!custom) {
      line(d,'h2',stale?t('Run the test again','Vuelve a comprobar el caso'):t('What will be checked?','¿Qué se comprueba?'));
      line(d,'p',t('First, whether the answer matches your expected value. Then, whether it cites the required source.',
        'Primero se comprueba si el dato coincide con el esperado. Después, si se citó la fuente exigida.'));
      return;
    }
    const r=quick.checkCase(engine,quick.prepare(custom));
    const s=r.b.status;
    line(d,'h2',mark(s)+' '+status(s),s);
    const first=r.b.checks.find(c=>c.id==='answer.value');
    const citation=r.b.checks.find(c=>c.id==='answer.support');
    line(d,'p',first.status==='verified'?t('Value matches','El dato coincide')+' · '+custom.expected:
      t('Value mismatch. Expected “','Dato incorrecto. Se esperaba «')+custom.expected+t('”, got “','» y se recibió «')+custom.b.value+t('”.','».'),first.status);
    line(d,'p',custom.b.cite==='source'?t('Required source cited.','Se citó la fuente exigida.'):
      custom.b.cite?t('Review the other source. Its relationship to the answer is unknown.','Revisa la otra fuente. Se desconoce si respalda el dato.'):
      t('Missing citation. The answer must cite your source.','Falta la cita. La respuesta debe citar tu fuente.'),citation.selection);
    if(r.a) {
      line(d,'p',t('Previous answer','Respuesta anterior')+' · '+status(r.a.status),'transition');
      const names={'answer.value':t('Value','Dato'),'answer.citation':t('Citation','Cita'),'answer.support':t('Support','Respaldo')};
      if(!r.changes.length) line(d,'p',t('No change in check results.','No cambiaron los resultados de las comprobaciones.'));
      for(const c of r.changes) line(d,'p',names[c.id]+' · '+status(c.from)+' → '+status(c.to),'diff');
    }
    line(d,'p','exit '+code(s),'exit');
  }
  function syncFields() {
    $('previous').hidden=!$('include').checked;
    $('otherLine').hidden=$('cite').value!=='other'&&(!$('include').checked||$('oldcite').value!=='other');
  }
  function invalidate() {
    $('notice').textContent='';
    stale=stale||!!custom;custom=null;
    $('warning').textContent='';
    syncFields();renderCustom();
  }
  $('custom').oninput=invalidate;
  // A test is only valid for the exact inputs visible in the form.
  $('custom').onreset=()=>{custom=null;stale=false;};
  $('clear').onclick=()=>{
    $('custom').reset();
    $('cite').value=$('oldcite').value='';
    custom=null;stale=false;invalidate();$('task').focus();
  };
  $('fill').onclick=()=>{
    if (['task','source','expected','actual','old','other'].some(id=>$(id).value)
        && !confirm(t('Replace this draft with the example?', '¿Sustituir el borrador por el ejemplo?'))) return;
    const f=quick.example('code',lang);
    $('task').value=f.task;$('source').value=f.source;$('expected').value='UTC';
    $('actual').value='UTC';$('cite').value='source';$('include').checked=true;
    $('old').value='UTC';$('oldcite').value='missing';$('other').value='';
    invalidate();$('actual').focus();
  };
  $('custom').onsubmit=e=>{
    e.preventDefault();
    invalidate();
    const val=id=>$(id).value.trim();
    const needed=['task','expected','source','actual','cite'];
    if($('include').checked) needed.push('old','oldcite');
    if(!$('otherLine').hidden) needed.push('other');
    let empty=needed.find(id=>!val(id));
    const same=!$('otherLine').hidden&&val('other')===val('source');
    if(empty||same) {
      $('warning').textContent=empty?t('Complete the highlighted field.','Completa el campo seleccionado.'):
        t('The sources are identical. Select the required source.','Las fuentes coinciden. Elige la fuente exigida.');
      $(empty||'other').focus();
      return;
    }
    const row=(v,c)=>({value:val(v),cite:val(c)==='missing'?'':val(c)});
    custom={kind:'custom',task:val('task'),expected:val('expected'),source:val('source'),key:'answer',
      good:'source',bad:'other',other:$('otherLine').hidden?'':val('other'),b:row('actual','cite'),
      a:$('include').checked?row('old','oldcite'):null};
    stale=false;
    renderCustom();
    $('results').focus({preventScroll:true});
    $('results').scrollIntoView({block:'nearest'});
  };
  function setupForm() {
    const hints={
      task:t('Which time zone does the CSV use?','¿Qué zona horaria usa el CSV?'),
      expected:'UTC',source:t('CSV timestamps use UTC.','El CSV usa la hora UTC.'),
      actual:t('e.g. UTC','p. ej., UTC'),old:t('e.g. local','p. ej., local'),other:t('Paste the other excerpt','Pega el otro fragmento')
    };
    for(const [id,hint] of Object.entries(hints)) $(id).placeholder=hint;
    const citations={'':t('Choose a source','Elige la fuente'),source:t('Required source','La fuente exigida'),
      missing:t('No citation','Sin cita'),other:t('Another source','Otra fuente')};
    for (const id of ['cite','oldcite']) options($(id),citations,$(id).value);
    syncFields();renderCustom();
  }
  function chosen() { return $('choice').value==='custom'?custom:sample($('choice').value); }
  function previewKit() {
    const x=chosen(), ok=x?.b.value&&(!x.a||x.a.value);
    $('getKit').disabled=!ok;
    if(!ok){$('kitInfo').textContent=t('Finish or reset the demo first.','Completa o reinicia la demo.');return;}
    const r=quick.checkCase(engine,quick.prepare(x));
    $('kitInfo').textContent=x.task+' · '+status(r.b.status)+' · exit '+code(r.b.status);
  }
  $('choice').onchange=previewKit;
  $('getKit').onclick=()=>save(chosen());
  $('copy').onclick=async()=>{
    const el=document.querySelector('.command code');
    try {
      await navigator.clipboard.writeText(el.textContent);
      $('copied').textContent=t('Copied','Copiado');
    }catch{
      const range=document.createRange();range.selectNodeContents(el);
      getSelection().removeAllRanges();getSelection().addRange(range);
      $('copied').textContent=t('Copy the selected command.','Copia el comando seleccionado.');
    }
  };
  $('yaml').textContent=files['caseflip.yml.example'];
  function route(keep=false) {
    $('notice').textContent='';
    const page=['#project','#case'].includes(location.hash)?location.hash.slice(1):'home';
    for (const id of ['home','case','project']) $(id).hidden=page!==id;
    for(const a of all('nav a')) {
      if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    }
    if(page==='project'){
      const choices={code:t('Software · CSV','Desarrollo · CSV'),rag:t('RAG · Returns','RAG · Devoluciones'),agent:t('Agent · Release','Agente · Publicación')};
      if(custom) choices.custom=t('My case','Mi caso');
      options($('choice'),choices,keep&&choices[$('choice').value]?$('choice').value:custom?'custom':kind);
      previewKit();
    }
    document.title='Caseflip · '+$(page).querySelector('h1').innerText.replaceAll('\n',' ');
    if(!keep){
      window.scrollTo(0,0);
      const h=$(page).querySelector('h1');
      h.tabIndex=-1;
      if(!$(page).contains(document.activeElement)) h.focus({preventScroll:true});
    }
  }
  function translate(next) {
    lang=next;
    caseflipLanguage.select(lang);
    for(const [el,en] of labels) el.textContent=t(en,el.dataset.es);
    for(const link of all('[data-page]')) link.href='./'+link.dataset.page+'?lang='+lang;
    for(const id of ['en','es']) $(id).setAttribute('aria-pressed',String(lang===id));
    $('warning').textContent=$('copied').textContent=$('notice').textContent='';
    label('restart',t('Reset this example','Reiniciar este ejemplo'));
    label('copy',t('Copy command','Copiar comando'));
    demoSetup();setupForm();route(true);
  }
  $('en').onclick=()=>translate('en');
  $('es').onclick=()=>translate('es');
  window.addEventListener('hashchange',()=>route());
  translate(lang);
})();
