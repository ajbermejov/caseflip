import http from 'node:http';
import { readFileSync, existsSync, appendFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import assert from 'node:assert/strict';
import { digest } from '../../src/repeat.mjs';
import { design, prompt, grammar, splits } from './design.mjs';
const [model, socketPath, file] = process.argv.slice(2);
const plan = JSON.parse(readFileSync(new URL('plan.json', import.meta.url), 'utf8'));
assert.deepEqual(plan, design());
assert.ok(
  Object.hasOwn(plan.modelInfo, model) && isAbsolute(socketPath) && file,
  'Pass q or s, the absolute local socket, and an output path or --smoke'
);
function ask(content, rule, seed) {
  const payload = JSON.stringify({
    model,
    messages: [{ role: 'user', content }],
    ...plan.options,
    seed,
    grammar: rule
  });
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        socketPath,
        path: '/v1/chat/completions',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      },
      (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (x) => {
          data += x;
        });
        res.on('error', reject);
        res.on('end', () => {
          try {
            assert.equal(res.statusCode, 200, data.slice(0, 300));
            const { choices, usage, model: served } = JSON.parse(data);
            assert.equal(served, model);
            assert.equal(typeof choices[0].message.content, 'string');
            resolve({
              raw: choices[0].message.content,
              finish: choices[0].finish_reason,
              promptTokens: usage.prompt_tokens,
              tokens: usage.completion_tokens
            });
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(120000, () => req.destroy(new Error('Local timeout')));
    req.end(payload);
  });
}
if (file === '--smoke') {
  console.log(
    await ask(
      'Return color and fruit for a yellow banana. Cite A. No actions.',
      grammar(['color', 'fruit']),
      33
    )
  );
} else {
  const seen = new Set();
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').trim().split('\n').filter(Boolean)) {
      const row = JSON.parse(line);
      const job = plan.jobs.find((j) => j.id === row.id);
      assert.ok(
        job &&
          job.input === row.input &&
          row.seed === job.seed &&
          row.model === model &&
          !seen.has(row.id)
      );
      seen.add(row.id);
    }
  }
  for (const split of splits) {
    const queue = plan.jobs.filter((j) => j.split === split && !seen.has(j.id));
    async function run() {
      while (queue.length) {
        const job = queue.shift(),
          content = prompt(job);
        assert.equal(digest(content), job.input);
        const start = performance.now(),
          at = new Date().toISOString();
        const result = await ask(content, plan.grammars[job.suite], job.seed);
        const ms = Math.round(performance.now() - start);
        appendFileSync(
          file,
          JSON.stringify({ model, id: job.id, input: job.input, seed: job.seed, at, ms, ...result }) +
            '\n'
        );
        seen.add(job.id);
        if (seen.size % 30 === 0)
          console.log(model, split, seen.size, '/', plan.jobs.length, new Date().toISOString());
      }
    }
    await Promise.all([run(), run(), run()]);
  }
  assert.equal(seen.size, plan.jobs.length);
}
