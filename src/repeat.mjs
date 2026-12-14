// An executable can only be chosen explicitly by the operator. Cases are data.
import { spawnSync } from 'node:child_process';
import { isAbsolute, join } from 'node:path';
import { createHash, randomInt } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { taskInput, validateCase, check } from './schema.mjs';
import { freshDir, save, json } from './reports.mjs';

export const arms = ['base', 'repeat', 'skill'];
export const digest = (value) => createHash('sha256').update(value).digest('hex');
export const fingerprint = (test) => digest(JSON.stringify(test));
export function skillBody(text) {
  const body = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim();
  check(body, 'Supply non-empty skill instructions');
  return body;
}

export function prepare(test, skill, rounds, path, promptFor) {
  validateCase(test);
  check(Number.isSafeInteger(rounds) && rounds >= 1 && rounds <= 100, 'Use 1–100 rounds');
  const body = skillBody(skill);
  const variants = Object.keys(test.variants);
  const prompts = new Map(
    variants.map((v) => [v, promptFor ? promptFor(v) : JSON.stringify(taskInput(test, v), null, 2)])
  );
  const folder = freshDir(path);
  mkdirSync(join(folder, 'inputs'));
  mkdirSync(join(folder, 'answers'));
  const jobs = [];
  for (let round = 0; round < rounds; round++) {
    const group = variants.flatMap((variant) => arms.map((arm) => ({ round, variant, arm })));
    for (let i = group.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [group[i], group[j]] = [group[j], group[i]];
    }
    for (const job of group) {
      const input =
        prompts.get(job.variant).trimEnd() + (job.arm === 'skill' ? '\n\n' + body : '') + '\n';
      const id = 'p' + String(jobs.length + 1).padStart(4, '0');
      save(join(folder, 'inputs'), id + '.txt', input);
      jobs.push({ ...job, id, inputHash: digest(input) });
    }
  }
  const plan = { caseId: test.id, caseHash: fingerprint(test), skillHash: digest(body), rounds, jobs };
  save(folder, 'plan.json', json(plan));
  return { folder, plan };
}

// Never load a runner or an argument list from disk metadata. A nonzero exit is
// an infrastructure error, not a bad answer. Preserve completed packets on disk.
export function execute({ folder, plan }, runner, progress = () => {}) {
  check(isAbsolute(runner), 'Pass an absolute path to a trusted local executable');
  const times = [];
  for (const { id, inputHash } of plan.jobs) {
    const input = readFileSync(join(folder, 'inputs', id + '.txt'), 'utf8');
    check(digest(input) === inputHash, 'Changed input ' + id);
    const start = performance.now();
    const res = spawnSync(runner, [], {
      input,
      encoding: 'utf8',
      timeout: 120000,
      maxBuffer: 2 ** 21,
      shell: false
    });
    check(
      !res.error && res.status === 0,
      'Local runner failed at ' + id + ' (' + (res.error?.code ?? res.signal ?? res.status) + ')'
    );
    const elapsedMs = Math.round(performance.now() - start);
    save(join(folder, 'answers'), id + '.txt', res.stdout);
    times.push({ id, elapsedMs });
    progress(id, times.length, plan.jobs.length);
  }
  save(folder, 'timing.json', json(times));
}

export function readStudy(test, folder) {
  validateCase(test);
  const plan = JSON.parse(readFileSync(join(folder, 'plan.json'), 'utf8'));
  check(plan.caseHash === fingerprint(test) && plan.caseId === test.id, 'Study case does not match');
  const { rounds, jobs } = plan;
  check(Number.isInteger(rounds) && rounds >= 1 && rounds <= 100, 'Invalid rounds');
  const variants = Object.keys(test.variants);
  check(jobs.length === rounds * variants.length * 3, 'Incomplete plan');
  const out = Array.from({ length: rounds }, () => Object.fromEntries(arms.map((k) => [k, {}])));
  const prompts = new Map();
  for (const [i, { round, arm, variant, id, inputHash }] of jobs.entries()) {
    check(
      id === 'p' + String(i + 1).padStart(4, '0') &&
        Number.isInteger(round) &&
        out[round] &&
        arms.includes(arm) &&
        variants.includes(variant) &&
        !Object.hasOwn(out[round][arm], variant),
      'Invalid or duplicate packet'
    );
    const key = (arm === 'skill' ? 'skill' : 'base') + '.' + variant;
    const prompt = readFileSync(join(folder, 'inputs', id + '.txt'), 'utf8');
    check(
      digest(prompt) === inputHash && (!prompts.has(key) || prompts.get(key) === prompt),
      'Unpaired inputs'
    );
    prompts.set(key, prompt);
    out[round][arm][variant] = readFileSync(join(folder, 'answers', id + '.txt'), 'utf8');
  }
  for (const variant of variants) {
    const base = prompts.get('base.' + variant),
      skill = prompts.get('skill.' + variant);
    check(
      skill.startsWith(base + '\n') && digest(skill.slice(base.length).trim()) === plan.skillHash,
      'Skill prompt does not match control'
    );
  }
  return { caseId: test.id, caseHash: plan.caseHash, skillHash: plan.skillHash, rounds: out };
}
