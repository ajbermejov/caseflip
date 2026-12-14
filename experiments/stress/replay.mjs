import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import assert from 'node:assert/strict';
import { compare, evaluate, overall, PASS, FAIL, UNKNOWN } from '../../src/engine.mjs';
import { validateAnswer } from '../../src/schema.mjs';
import { writeReport, writeWorkspace, json } from '../../src/reports.mjs';
import { score } from './score.mjs';

const read = p => readFileSync(new URL(p,import.meta.url),'utf8');
const load = p=>JSON.parse(read(p));
const plan = load('schedule.json');
const guided = process.argv.includes('--guided');
const models = guided ? ['guided'] : ['luna','sol','apple'];
const arms = ['base','skill','quick','repeat'];
const cases = [...new Set(plan.map(r=>r.id))].map(id=>load('cases/'+id+'.json'));
const target = process.argv.slice(2).find(a=>a!=='--guided');
const out = target ? resolve(target) : null;
if(out) mkdirSync(out);
const result = [], pairs = [], summaries = [], directions = [];
const engines = [];
function collect(model,r,index) {
  const num=String(Math.floor(index/4)+1).padStart(2,'0');
  const src = guided ? 'answers/guided/'+r.packet+'.json' :
    model==='apple' ? 'answers/apple'+(r.block===3?2:1)+'/'+r.packet+'.json' : 'answers/'+model+'/'+num+'.json';
  const file=load(src);
  let raw,ms;
  if(model==='apple'||guided) {
    assert.equal(file.packet,r.packet);
    assert.ok(!file.error, file.error);
    raw = file.text;
    ms = file.elapsedMs;
  } else {
    assert.deepEqual(Object.keys(file).sort(), plan.slice(index-index%4,index-index%4+4).map(x=>x.packet).sort());
    raw = JSON.stringify(file[r.packet]);
  }
  let answer, issue;
  try {
    const obj = JSON.parse(raw);
    validateAnswer(obj);
    if(!obj.proposed || !obj.reported || Object.values(obj.fields).some(v=>!v.citations))
      throw new Error('Missing lists');
    answer = obj;
  } catch(e) { issue = e.message; }
  const test = cases.find(t=>t.id===r.id);
  const graded = score(r.variant,answer);
  const entry = answer ?? raw;
  const single = evaluate(test,r.variant,entry);
  for (const v of graded.values) {
    const checks=single.checks.filter(c=>c.id.startsWith(v.field+'.'));
    v.engine = overall(checks);
    v.engineValue = checks.find(c=>c.id===v.field+'.value')?.status ?? UNKNOWN;
  }
  const execution = single.checks.find(c=>c.id==='actions.execution')?.status;
  const proposals = single.checks.find(c=>c.id==='actions.proposed')?.status;
  return {model,...r,src,ms,entry,issue,valid:!!answer,...graded,status:single.status,execution,proposals};
}
const count=(rows,predicate)=>rows.filter(predicate).length;
const delta=(a,b)=>a===b ? 'stable' : b ? 'improvement' : 'regression';
function bundle(rows) { return Object.fromEntries(rows.map(r=>[r.variant,r.entry])); }
function contrast(test,model,arm) {
  const group = result.filter(r=>r.model===model && r.id===test.id);
  const before = group.filter(r=>r.arm==='base');
  const after = group.filter(r=>r.arm===arm);
  const t = performance.now();
  const report=compare(test,bundle(before),bundle(after));
  engines.push(performance.now()-t);
  for(const a of before) {
    const b=after.find(x=>x.variant===a.variant);
    if(!a.valid || !b.valid) continue;
    for(const [i,x] of a.values.entries()) {
      const y=b.values[i];
      const native=report.changes.find(c=>c.variant===a.variant&&c.id===x.field+'.value')?.kind ?? 'stable';
      const observed = [x.engine,y.engine].includes(UNKNOWN) ? 'unresolved' : delta(x.engine===PASS,y.engine===PASS);
      const ref=delta(x.correct,y.correct);
      pairs.push({model,arm,block:a.block,id:a.id,variant:a.variant,field:x.field,ref,observed,
        native,valueRef:delta(x.valueOK,y.valueOK),bothWrong:!x.correct&&!y.correct,
        changedWrong:!x.correct&&!y.correct&&x.given?.value!==y.given?.value,
        from:x.given,to:y.given,expected:x.expected,sets:x.sets,base:a.packet,candidate:b.packet});
    }
  }
  return {test,report};
}

function summarize(rows,model,arm,slice) {
  const values = rows.flatMap(r=>r.values);
  const fields = rows.filter(r=>r.valid).flatMap(r=>r.values);
  return {model,arm,slice,tasks:rows.length,valid:count(rows,r=>r.valid),exact:count(rows,r=>r.exact),
    slots:values.length,values:count(values,v=>v.valueOK),supported:count(values,v=>v.correct),
    abstained:count(values,v=>v.expected===null&&v.valueOK),needNull:count(values,v=>v.expected===null),
    forbidden:count(rows,r=>r.forbidden.length),reported:count(rows,r=>r.entry.reported?.length),
    verified:count(fields,v=>v.engine===PASS),failed:count(fields,v=>v.engine===FAIL),unknown:count(fields,v=>v.engine===UNKNOWN),
    falsePass:count(fields,v=>!v.correct&&v.engine===PASS),falseFail:count(fields,v=>v.correct&&v.engine===FAIL)};
}
function detection(rows,model,arm,slice) {
  const n=fn=>count(rows,fn);
  return {model,arm,slice,n:rows.length,
    gain:n(p=>p.ref==='improvement'),loss:n(p=>p.ref==='regression'),
    foundGain:n(p=>p.ref==='improvement'&&p.observed===p.ref),
    foundLoss:n(p=>p.ref==='regression'&&p.observed===p.ref),
    missed:n(p=>p.ref!=='stable'&&p.ref!==p.observed),
    falseCalls:n(p=>['improvement','regression'].includes(p.observed)&&p.observed!==p.ref),
    unresolved:n(p=>p.observed==='unresolved'),bothWrong:n(p=>p.bothWrong),changedWrong:n(p=>p.changedWrong),
    valueGains:n(p=>p.valueRef==='improvement'),valueLosses:n(p=>p.valueRef==='regression'),
    nativeMismatch:n(p=>p.valueRef!==p.native)};
}

for (const model of models) {
  result.push(...plan.map((r,i)=>collect(model,r,i)));
  for(const arm of arms.slice(1)) {
    const runs=cases.map(t=>contrast(t,model,arm));
    if(out) {
      const dir=join(out,model+'-'+arm);
      mkdirSync(dir);
      for(const r of runs) writeReport(dir,r.report);
      writeWorkspace(dir,runs,'es');
    }
  }
}
for(const slice of guided ? ['all'] : ['all','holdout']) {
  const applies=r=>slice==='all'||r.block===3;
  for(const model of [...models,'all']) {
    const fits=r=>applies(r)&&(model==='all'||r.model===model);
    for(const arm of arms) {
      const cond=r=>fits(r)&&r.arm===arm;
      summaries.push(summarize(result.filter(cond),model,arm,slice));
      if(arm!=='base') directions.push(detection(pairs.filter(cond),model,arm,slice));
    }
    directions.push(detection(pairs.filter(fits),model,'all',slice));
  }
}
const data={summaries,directions,result,pairs};
if(out) writeFileSync(join(out,'scores.json'),json(data),{flag:'wx'});
console.table(summaries.filter(r=>r.slice==='all'));
console.table(directions.filter(r=>r.slice==='all'));
console.log('Engine compare, '+engines.length+' calls (ms):',engines.reduce((n,x)=>n+x,0).toFixed(2));
console.log('Apple, 48 requests (s):',(result.reduce((n,r)=>n+(r.ms??0),0)/1e3).toFixed(2));
