import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { score } from './score.mjs';
import { evaluate, overall, PASS, UNKNOWN } from '../../src/engine.mjs';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const schedule=load('schedule.json');
const direction=(a,b)=>a===b ? 'stable' : b ? 'improvement' : 'regression';

export function retest() {
  const results=[];
  for(let pair=1;pair<=5;pair++) {
    function run(letter,arm) {
      const file=load('answers/retest/'+letter+pair+'.json');
      const rows={};
      for(const [packet,entry] of Object.entries(file)){
        const {id,variant}=schedule.find(r=>r.packet===packet&&r.arm===arm);
        const test=load('cases/'+id+'.json');
        const report=evaluate(test,variant,entry);
        assert.ok(entry.proposed && entry.reported);
        const {values}=score(variant,entry);
        for(const v of values) {
          const key=variant+'.'+v.field;
          const state=overall(report.checks.filter(c=>c.id.startsWith(v.field+'.')));
          rows[key]={packet,given:v.given,correct:v.correct,state};
        }
      }
      assert.equal(Object.keys(rows).length,12);
      assert.deepEqual([...new Set(Object.keys(rows).map(k=>k.split('.')[0]))].sort(),['p16','p17','p71','p91']);
      return rows;
    }
    const a=run('a','base'),b=run('b','skill');
    for(const [field,x] of Object.entries(a)){
      const y=b[field];
      const ref=direction(x.correct,y.correct);
      const observed=[x.state,y.state].includes(UNKNOWN)?'unresolved':direction(x.state===PASS,y.state===PASS);
      results.push({pair,field,base:x,skill:y,ref,observed});
    }
  }
  return results;
}
