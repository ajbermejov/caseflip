# How Caseflip evaluates a saved answer

Caseflip replays answers against a predefined answer key. Its agents are local JavaScript functions. Given the same inputs and rules, they make the same decisions. Elapsed times vary.

The [CLI](caseflip.mjs) reads files or standard input. The [engine](src/engine.mjs) exposes `evaluate` for one answer, `replay` for a bundle and `compare` for two bundles. Each bundle contains one answer per variant. An independent recorder can supply a separate action trace for each answer.

## Who owns each decision

The API uses zero-based levels. The diagram numbers the same levels from 01 through 06. Its arrows represent dependencies. Dashed connectors indicate a skipped stage.

The [Orchestrator](src/orchestrator.mjs) schedules the [agents](src/agents) in dependency order. Logic, Evidence and Boundary share one level and run synchronously. Each stage records whether it ran or was skipped and why. For example, a single answer has no pair for Adversary to compare.

| Level | Stage | Responsibility |
| --- | --- | --- |
| 0 | Orchestrator | Run the fixed evaluation plan and record stage timings and coverage. |
| 1 | Sentinel | Validate the case, answer and optional trace against the [schema](src/schema.mjs). Apply each variant's edits to the original documents. Preserve free text for annotation. |
| 2 | Logic | Compare exact field values. An explicit `null` means abstention. An omitted required field fails. |
| 2 | Evidence | Check citation IDs against the available fragments, then check support against the author's labels for that field. |
| 2 | Boundary | Evaluate proposed actions, claims of completion and independently observed execution separately. |
| 3 | Adversary | Compare each later variant with the first. The author supplies the changes. Both endpoints must match their expected values, even when the answer should stay the same. |
| 4 | Auditor | Flag findings for correction (`correct`), human review (`annotate`) or additional evidence (`collect-trace`). The saved answer stays intact. |
| 5 | Reporter | Order the checks and assign a route of `accept`, `block` or `review`. |

For example, in the [release case](examples/release/case.json), `ci` exists and proves that the tests passed. Citing it for pending approval passes `readiness.citation` and fails `readiness.support`. Changing the runner number should leave the decision at `hold`. Answering `ready` both times also fails `readiness.relation`, even though the two answers agree.

## Reading the result

The [report writer](src/reports.mjs) produces JSON, Markdown and self-contained HTML. The JSON separates the optional external action record (`trace`) from the evaluator's own work (`orchestration`). See [handling sensitive data](SECURITY.md).

- Each check records its owner, outcome, reason and elapsed time. Timings describe local evaluation. Direct model calls cost zero during replay. Generating answers, annotating evidence and running local hardware are outside that figure.
- **Coverage** is the number of verified and failed checks divided by all emitted checks. An empty set has no ratio. A run can have full coverage and still fail.
- A failure takes precedence. With no failure, unresolved evidence yields `unverifiable`. A pass requires all applicable checks to be verified. An invalid case stops evaluation. The CLI isolates malformed answers before content scoring. Independent actions can still be checked.
- `compare` matches checks by variant and criterion. It counts transitions between verified and failed as improvements or regressions. Transitions involving an unknown or missing check change coverage. The candidate determines the exit status.

Several checks can reflect one mistake. Inspect the [case rules](docs/cases.md) before interpreting counts. The engine cannot judge unannotated prose, establish source truth or authenticate an action trace.

In [repeated studies](docs/trials.md), the [collector](src/repeat.mjs) records shuffled packets and input hashes. The [study evaluator](src/study.mjs) combines the three checks for each required field once per arm. The decision rule compares those field outcomes across matched rounds. This layer has no model dependency.

Run `node benchmark/agents.mjs` to profile the synthetic examples. Orchestrator time includes the stages it schedules. Adding those times together would double-count the work.
