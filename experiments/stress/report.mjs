// Replays saved generations offline. Never starts an assistant.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { retest } from './retest.mjs';
import { render } from './summary.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const base = fileURLToPath(new URL('.',import.meta.url));
const dir = resolve(process.argv[2]??'reports/stress');
const read = p=>readFileSync(join(dir,p),'utf8');
const put = (p,data)=>writeFileSync(join(dir,p),data,{flag:'wx'});
// Stop if any recorded input or response has changed.
for(const line of readFileSync(join(base,'SHA256SUMS'),'utf8').trim().split('\n')) {
  const [hex,file]=line.split('  ');
  assert.equal(createHash('sha256').update(readFileSync(join(base,file))).digest('hex'),hex,file);
}
mkdirSync(dirname(dir),{recursive:true});
mkdirSync(dir);
for(const key of ['main','extra']) {
  const args=[join(base,'replay.mjs'),join(dir,key)];
  if(key==='extra')args.push('--guided');
  const log=execFileSync(process.execPath,args,{encoding:'utf8'});
  put(key+'/replay.txt',log);
  console.log(log.trim().split('\n').slice(-2).join('\n'));
}
const main=JSON.parse(read('main/scores.json'));
const extra=JSON.parse(read('extra/scores.json'));
const follow=retest();
put('retest.json',JSON.stringify(follow,null,2)+'\n');
for(const f of ['PLAN.md','SUPPLEMENT.md','FOLLOWUP.md','reference.json','SHA256SUMS'])
  copyFileSync(join(base,f),join(dir,f));
copyFileSync(join(base,'../../skills/evidence-check/SKILL.md'),join(dir,'SKILL.md'));
put('README.md',readFileSync(join(base,'README.md'),'utf8').replace('../../skills/evidence-check/SKILL.md','SKILL.md'));
put('index.html',render(main,extra,follow));
console.log('Caseflip · '+join(dir,'index.html'));
