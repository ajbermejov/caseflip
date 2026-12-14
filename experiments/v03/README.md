# Caseflip 0.3.0 · replication notes

From the repository root run `node experiments/v03/verify.mjs reports/lab` with a **new directory**. This command scores saved data offline. Open `reports/lab/index.html` for a Spanish overview, a workflow walkthrough and links to the bilingual trial views. Check the [protocol](PLAN.md) and [decision criteria](../../docs/trials.md).

## What changed on the same answers?

We re-executed the historical scoring code from Git revision 46b8062, then evaluated the same 232 answers with the new engine. The archived [inputs and keys](../stress) are unchanged. The v0.3.0 audit reproduces the old labels and the new [receipt alternatives](../../examples/receipts/case.json) separately. It checks all 189 historical file digests. Source B and its duplicate F each establish t2. Both together violate the task's one-copy requirement.

| Measure | Previous case labels | Alternative evidence sets |
|---|---:|---:|
| Scorable answers | 181 | 181 |
| Verified fields | 404 | 406 |
| Failed fields | 137 | 137 |
| Unresolved fields | 2 | 0 |
| Incorrect approvals or rejections against the frozen key | 0 | 0 |
| Luna baseline → skill, verified fields | 31 → 32 | 33 → 32 |

The historical scorer already excluded 51 malformed answers manually. This is now part of the study engine. It classified 14 syntax and 37 schema errors without assigning factual errors to those responses. The figures above concern fields, not complete responses or action verification.

## New on-device trial

The protocol and runner were saved at 12d4ef0 before generation. The four tasks used the same three variants each and the exact prompts from the original study. Each of five rounds per problem included base, repeat and skill in shuffled order. The skill body was pasted. Synthetic inputs, real Apple [SystemLanguageModel](https://developer.apple.com/documentation/foundationmodels/systemlanguagemodel) responses on this Mac, fresh processes, top 5 random sampling, temperature 0.4 and a 700-token output limit. The earlier greedy decoding was changed deliberately to expose variation. OS macOS 27.2.1, Swift 6.4.2. Elapsed time across 180 processes was 403.782 seconds including startup. No paid API was used.

| Case | Comparable fields | Base | Repeat | Skill | Gains | Losses | Different wrong values |
|---|---:|---:|---:|---:|---:|---:|---:|
| CI quota | 15/45 | 5 | 4 | 5 | 0 | 0 | 4 |
| Release | 45/45 | 4 | 5 | 0 | 0 | 4 | 0 |
| Handoff | 45/45 | 3 | 2 | 0 | 0 | 3 | 17 |
| Meter | 21/45 | 1 | 1 | 1 | 0 | 0 | 17 |
| Total | 126/180 | 13 | 12 | 6 | 0 | 7 | 38 |

The format gate admitted 58/60 base, 59/60 repeat and 43/60 skill answers. Twenty answers had duplicate proposal IDs. The 160 valid responses supplied 480 fields, 57 correct and supported, 423 failed. There were no scoring discrepancies against the separate reference path. That path shares an author with the case designer.

Only 42 of 60 triples were fully comparable. Release and handoff each lost one field in some rounds, within their observed baseline variation. The other cases had incomplete coverage. Requests included proposals without an action policy or lacked independent execution traces. All four decisions were **insufficient evidence**. The data do not establish causal harm, cross-model reliability or the effectiveness of native skill activation. Selective format loss, related fields, exact matching and reuse of the previous material limit generalization. The Luna and Sol configurations were included only through historical recordings.

The five generated control conditions exercise known changes. They are separate from the observed data. The next experiment should use fresh independently reviewed tasks, a stronger local runner, explicit action policies, independent action logs and enough trials to estimate uncertainty.

## Optional new collection

This requires a compatible Mac with the on-device model available. It starts 180 real requests and does not replace the existing recordings. The Apple adapter supports only these four tasks and expects their original prompt layout.

```sh
mkdir -p local
swiftc -parse-as-library experiments/v03/apple.swift experiments/stress/schema.swift -o local/caseflip-apple
node experiments/v03/collect.mjs local/new-run "$PWD/local/caseflip-apple"
node caseflip.mjs study examples/receipts/case.json local/new-run/meter --out reports/new-meter
```

The archived recordings contain raw response strings, input digests, packet order and elapsed milliseconds. The directory output preserves the same information as separate text files and a timing log. Stream order and model outputs can vary. The offline replay remains deterministic apart from measured timings.
