import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
export const digest = value => createHash('sha256').update(value).digest('hex');
export const plan = JSON.parse(read('plan.json'));
export const jobs = [];
for (const test of plan.cases) {
  for (const seed of plan.seeds) {
    for (const arm of test.target ? ['base', 'auto', 'forced'] : ['base', 'auto']) {
      const id = [test.id, seed, arm].join('/');
      const policy = arm === 'forced' ? plan.skills.find(s => s.name === test.target) : null;
      const request = {
        instructions: plan.instructions + (policy ? '\n\n' + policy.body : ''),
        tools: arm === 'auto' ? plan.skills : [],
        seed, prompt: test.prompt
      };
      jobs.push({ id, arm, test, request, requestHash: digest(JSON.stringify(request)) });
    }
  }
}
jobs.sort((a, b) => digest(a.id) < digest(b.id) ? -1 : 1);
export const protocol = Object.fromEntries(
  ['plan.json', 'PLAN.md', 'pilot.mjs', 'apple.swift', 'collect.mjs'].map(file => [file, digest(read(file))])
);
