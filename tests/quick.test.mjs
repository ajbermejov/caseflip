import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { browserEngine } from '../scripts/browser-engine.mjs';
import * as engine from '../src/engine.mjs';
import { prepare, checkCase, example } from '../site/cases.mjs';

const web = runInNewContext(browserEngine()+'\nCaseflip', {performance});
function expected(data, expectedA, expectedB) {
  const local = checkCase(engine,data);
  const remote = web.quick.checkCase(web.engine, data);
  const normalize = value => JSON.parse(JSON.stringify(value,(k,v)=>k==='elapsedMs'?0:v));
  assert.deepEqual(normalize(remote),normalize(local));
  assert.equal(local.b.status,expectedB);
  assert.equal(local.a?.status,expectedA);
}
for (const lang of ['en','es']) {
  for (const kind of ['code','rag','agent']) {
    test('starter · '+lang+' · '+kind+' · same rules in the browser and CLI',()=>{
      const x=example(kind,lang);
      const baseline=kind==='agent'?'unverifiable':'verified';
      expected(prepare(x),baseline,'failed');
      x.b={...x.a};
      expected(prepare(x),baseline,baseline);
      x.b.value='wrong';
      expected(prepare(x),baseline,'failed');
    });
  }
}
test('a missing citation fails, an unreviewed document remains unresolved',()=>{
  const x={...example('code','es'),kind:'custom',a:null};
  expected(prepare(x),undefined,'unverifiable');
  x.b.cite='';
  expected(prepare(x),undefined,'failed');
  x.b.cite=x.good;
  expected(prepare(x),undefined,'verified');
});
test('portable runner reproduces all three states and rejects invalid input',t=>{
  const dir=mkdtempSync(join(tmpdir(),'caseflip-check-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  for (const [file,source] of Object.entries(web.files)) {
    const path=join(dir,file);
    mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,source);
  }
  const x={...example('code','es'),kind:'custom',a:null};
  const run=()=>spawnSync(process.execPath,[join(dir,'run.mjs')],{encoding:'utf8'}).status;
  for (const [cite,exit] of [[x.good,0],['',1],[x.bad,2]]) {
    x.b.cite=cite;
    const {test,after}=prepare(x);
    writeFileSync(join(dir,'case.json'),JSON.stringify(test));
    writeFileSync(join(dir,'after.json'),JSON.stringify(after));
    assert.equal(run(),exit);
  }
  writeFileSync(join(dir,'after.json'),'{}');
  assert.equal(run(),3);
});
test('web exports local data as a standard ZIP with a fixed set of paths',async()=>{
  const archive=runInNewContext(readFileSync(new URL('../site/archive.js',import.meta.url),'utf8')+';caseArchive',{TextEncoder,Blob});
  const data=await archive({'case.json':'{"dato":"ñ"}'}).arrayBuffer();
  const view=new DataView(data);
  assert.equal(view.getUint32(0,true),0x04034b50);
  assert.equal(view.getUint32(data.byteLength-22,true),0x06054b50);
  assert.throws(()=>archive({'../file':'disallowed'}));
});
