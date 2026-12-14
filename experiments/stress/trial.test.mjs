import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const here=fileURLToPath(new URL('.',import.meta.url));
const read=(path)=>readFileSync(path,'utf8');
test('the 12 packets per arm are paired with the original skill body',()=>{
  const plan=JSON.parse(read(join(here,'schedule.json')));
  const skill=read(join(here,'../../skills/evidence-check/SKILL.md')).trim().split('\n\n').at(-1);
  assert.equal(new Set(plan.map(r=>r.packet)).size,48);
  for(const row of plan.filter(r=>r.arm==='base')){
    const input=arm=>{
      const r=plan.find(p=>p.variant===row.variant&&p.arm===arm);
      return read(join(here,'inputs',r.packet+'.txt'));
    };
    assert.equal(input('base'),input('repeat'));
    assert.equal(input('skill'),input('base')+'\n'+skill+'\n');
    assert.ok(input('quick').startsWith(input('base')));
  }
});

test('recorded responses replay both ways, separately from follow-ups',t=>{
  const dir=mkdtempSync(join(tmpdir(),'caseflip-trial-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const folder=join(dir,'report');
  execFileSync(process.execPath,[join(here,'report.mjs'),folder]);
  const load=p=>JSON.parse(read(join(folder,p)));
  const main=load('main/scores.json'),extra=load('extra/scores.json');
  assert.equal(main.result.length,144);
  assert.equal(main.result.filter(r=>r.valid).length,97);
  const scope=main.directions.find(r=>r.model==='all'&&r.arm==='all'&&r.slice==='all');
  assert.deepEqual([scope.n,scope.foundGain,scope.foundLoss,scope.unresolved,scope.falseCalls,scope.missed,scope.nativeMismatch],[216,5,6,6,0,0,0]);
  const changes = a=>main.pairs.filter(p=>p.arm===a&&p.ref!=='stable').map(p=>p.variant+'.'+p.field+'.'+p.ref);
  assert.deepEqual(changes('skill'),['p17.used.regression','p17.spare.regression','p16.due.improvement']);
  for(const key of changes('skill'))assert.ok(changes('repeat').includes(key));
  const held=main.pairs.filter(p=>p.arm==='skill'&&p.block===3);
  assert.equal(held.length,24);
  assert.ok(held.every(p=>p.ref==='stable'&&!p.bothWrong));
  assert.equal(main.result.filter(r=>r.valid).flatMap(r=>r.values).filter(v=>v.correct&&v.engine==='unverifiable').length,2);
  assert.ok(main.result.filter(r=>r.valid&&r.id==='handoff').every(r=>r.execution==='unverifiable'));
  const paired=extra.pairs.filter(p=>p.arm==='skill');
  assert.equal(paired.length,33);
  const digest=paired.find(p=>p.variant==='p53'&&p.field==='digest');
  assert.equal(digest.from.value,digest.to.value);
  assert.equal(digest.observed,'regression');
  assert.equal(digest.native,'stable');
  const follow=load('retest.json');
  assert.equal(follow.filter(f=>f.base.correct).length,58);
  assert.equal(follow.filter(f=>f.skill.correct).length,58);
  assert.ok(follow.every(f=>f.observed==='stable'));
});
