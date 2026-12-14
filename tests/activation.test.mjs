import test from 'node:test';
import assert from 'node:assert/strict';
import { jobs, plan, read } from '../experiments/activation/pilot.mjs';
import { classify, score, verify } from '../experiments/activation/verify.mjs';

const rows = read('recordings.jsonl')
  .trimEnd()
  .split('\n')
  .map((line) => JSON.parse(line));

test('Activation packets keep prompts paired and register policies only on the auto arm', () => {
  assert.equal(new Set(jobs.map((x) => x.id)).size, 48);
  for (const { request, test: question, arm } of jobs) {
    assert.equal(request.prompt, question.prompt);
    assert.deepEqual(request.tools, arm === 'auto' ? plan.skills : []);
    assert.deepEqual(Object.keys(request).sort(), ['instructions', 'prompt', 'seed', 'tools']);
    assert.equal(request.instructions.startsWith(plan.instructions), true);
    for (const policy of plan.skills) {
      assert.equal(
        request.instructions.includes(policy.body),
        arm === 'forced' && question.target === policy.name
      );
      assert.ok(!request.prompt.includes(policy.body));
    }
  }
});

test('A claim of activation is not a recorded delivery and mixed deliveries are wrong', () => {
  const i = jobs.findIndex((job) => job.arm === 'auto' && job.test.target);
  const job = jobs[i],
    row = rows[i];
  const claim = { ...row, answer: 'I loaded the requested policy.', deliveries: [] };
  assert.equal(classify(job, claim).classification, 'missed');
  assert.equal(classify(job, { ...row, deliveries: plan.skills }).classification, 'wrong');
  const altered = { ...row.deliveries[0], body: 'invented' };
  assert.throws(() => classify(job, { ...row, deliveries: [altered] }));
  const failed = { ...claim, answer: undefined, error: 'Unavailable' };
  assert.equal(classify(job, failed).classification, 'error');
  const j = jobs.findIndex((x) => x.arm === 'base');
  assert.throws(() => classify(jobs[j], { ...rows[j], deliveries: row.deliveries }));
});

test('Local activation replay preserves answers, turn counts, order and controls', () => {
  const report = verify();
  assert.equal(report.completed, 48);
  assert.equal(report.errors, 0);
  assert.equal(report.auto.expectedOnly, 12);
  assert.equal(report.auto.falseActivations, 4);
  assert.deepEqual(report.answers, {
    base: { total: 12, correct: 4 },
    auto: { total: 12, correct: 0 },
    forced: { total: 12, correct: 6 }
  });
  assert.equal(report.controls.base.correct, 6);
  assert.equal(report.controls.auto.correct, 2);
  assert.equal(
    rows.filter(
      (r, i) => jobs[i].arm === 'auto' && jobs[i].test.target && r.answer.includes(jobs[i].test.key)
    ).length,
    2
  );
  assert.throws(() =>
    score(
      rows
        .slice(1)
        .map((r) => JSON.stringify(r))
        .join('\n')
    )
  );
  assert.throws(() =>
    score(
      [...rows]
        .reverse()
        .map((r) => JSON.stringify(r))
        .join('\n')
    )
  );
});
