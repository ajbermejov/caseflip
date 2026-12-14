# Local agent benchmark

Run from the repository root with Node.js 22 or later. No installation or API key is required.

```sh
node benchmark/agents.mjs
node benchmark/agents.mjs --warmup 10 --iterations 100 --json
node benchmark/agents.mjs --warmup 0 --iterations 1
```

By default the script discards 10 warmup batches and measures 100 batches. Both flags take whole numbers. Warmup can be zero and iterations must be positive. Use `--help` for the syntax. The script writes a table to stdout, or one JSON object with `--json`. It creates no files. A completed run exits 0 even when synthetic answers fail checks. Invalid arguments and input errors exit 3.

## What one batch measures

The script loads the four example cases and their saved answer bundles once. Each batch calls `compare(test, before, after)` once per case in order. Release has four variants, dossier and meeting have three each, and timezone has one. That gives 11 variants and 22 answer evaluations per batch. The [frozen pilot](PLAN.md) has a separate scope and excludes the timezone tutorial.

| Output | Interpretation |
|---|---|
| `wallMs` | Elapsed milliseconds per batch, including validation, orchestration and comparison. File reads, warmup, statistics and printing are excluded. |
| `agents[].elapsedMs` | Local milliseconds per invocation that ran, pooled across cases and both answer bundles. Skips are counted separately. |
| `ran`, `skipped` | Counts across measured batches. For example, Adversary skips the reference variant in each bundle, giving eight skips per batch. |
| `coverage` | Resolved checks divided by total checks. Both verified and failed checks are resolved. Unverifiable checks stay in the denominator. The JSON includes each count. |
| `modelCalls`, `costUsd` | Model requests and direct API charges in USD across measured batches. Both are zero for local rules. Hardware and the cost of producing answers are outside this measurement. |

The median averages the middle pair for an even sample count. The p95 is the observation at rank `ceil(0.95 × n)` in ascending order, starting at rank 1. An empty timing sample or a coverage ratio with no checks appears as `n/a` in the table and `null` in JSON.

Orchestrator time includes the stages it schedules. Sentinel includes shared bundle validation on the reference variant. The overall coverage counts each check once. Avoid summing stage times or adding the Orchestrator row to specialist counts.

Repeated batches reuse the same synthetic answers. Coverage measures how often the rules can make a decision, and says nothing about model quality or generation latency. Timing varies with Node.js, machine load, garbage collection and timer resolution. Compare repeated runs on the same setup. There is no speed threshold.
