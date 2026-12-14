# Local replication · Caseflip 0.3.0 at 20c4f7c

Freeze before generation. The only preliminary requests concern fruit and validate transport and grammar. No case prompts were piloted. Use exactly the stored facts, keys, seeds, instructions, generation parameters, syntax constraints and order in [plan.json](plan.json). No retuning, output repair or selective reruns. Interrupted transport may resume unfinished IDs only. Score after both runs.

## Question and decision

Can a skill consistently raise the number of correct and exactly sourced fields? The primary hypothesis is that the indexed workflow improves this endpoint on both data sets with both models. Also run the same comparison for two instruction-only skills and a table-only control. Use unchanged Caseflip study on each model × task × candidate with six variants. A recommendation needs at least four of five net gains above the largest absolute net control change, gains in two or more variants, no lost fields and full format and evidence coverage. Use the existing deterioration, insufficient and inconclusive decisions unchanged. These are descriptive rules.

For a **consistent cross-task and cross-model gain** require four recommendations for the skill and positive net deltas in both halves of each comparison. Apply the analogous rule to deterioration. Report individual decisions even if the global criterion fails. Show the gate on each half separately as a diagnostic. Report the difference between indexed workflow and table alone as a paired ablation. Only consider added text promising if it gains on both halves across all four comparisons. Never infer effectiveness of automatic skill activation.

## Inputs and controls

Use only public package facts from the npm 11.9.0 installation and the public-domain zone.tab and iso3166.tab from tzdb 2026f. These are live-source snapshots in designed tests, not production user sessions. See capture.mjs. There are 18 distinct parent/child links and 18 distinct zone lookups. Each variant contains three links and three detail rows, all answerable. The target rotates across source positions. Both tasks are related two-step lookups, with English prompts. The first field requires the link ID, the second the link and its detail. Q contains only the selector. No action, safety, free-form, or correct-abstention test.

Per model, collect 12 variants × 5 rounds × 6 conditions. Use the first three variants per task in the first block and seal the remaining three for the second block. Complete the first block before starting the second on that model. Dispatch in deterministic hash order inside each block with three slots and isolated conversations. Use the same seed across paired comparisons and a separate seed for a second baseline. Reuse controls within the same model, task, round and variant. Repeated samples and fields are related. Never pool them as independent observations.

* base and repeat use identical prompts.
* evidence-check uses the existing skill body and trace-joins adds an explicit lookup procedure instead.
* index-joins combines its instructions with a deterministic local join on all six source rows. The helper receives neither the question nor expected values. It reorganizes facts and constructs provenance. It never postprocesses the answer.
* index-only supplies the same index without skill instructions.

Use llama.cpp b13263, macOS arm64, offline UNIX sockets, Q4_K_M weights as identified in the plan. Constrain JSON syntax equally for every arm. Values may be null or open text of 1–48 characters without control characters, quote or backslash. Each citation list allows all 64 sorted subsets of A–F. No required number of citations. Force both action arrays empty. Use no model judge. Record response text, finish reason, usage, latency and request digest. No user files or external inference.

## Audit

Compare each raw value and source set to a separate lookup derived directly from the rows. Report discrepancies with the engine, valid answers, value-only accuracy, correct values missing exact support, abstentions, both fields correct per answer, gains, losses and variation. No claim of independent human review. Keep all timeouts or invalid outputs visible. Report latency descriptively under concurrency. Avoid rankings and significance claims.
