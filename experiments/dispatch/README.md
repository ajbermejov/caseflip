# Dispatch · a real pair of responses

One exploratory run on **synthetic** shipping records. The trial used two independent sessions of the same assistant with no inherited conversation, tools or supplied answer keys. Both used the same default settings. The public protocol omits the provider name. No external model APIs were added to Caseflip. No independent platform or model comparison was conducted.

The [reference and plan](PLAN.md) were committed before collection (9f854ac). The control received [input.txt](input.txt) verbatim. The guided run received that text, a newline and the final paragraph of [evidence-check](../../skills/evidence-check/SKILL.md). The four variants were batched together in each session. The files [control.json](control.json) and [guided.json](guided.json) preserve the identical JSON responses. This tests pasted instructions. Native skill activation was not measured.

| First and only response | Verified variants | Correct values | Correct abstentions | Failed / unknown checks |
|---|---:|---:|---:|---:|
| Control | 4/4 | 8/8 | 1/1 | 0 / 0 |
| Guided | 4/4 | 8/8 | 1/1 | 0 / 0 |

The original question already explained how to handle disputes. There was no observed improvement and no room to improve on these labels. A single pair, suggestive variant names, the shared model family and seeing related variants together all limit interpretation. Exact service build, sampling settings, cost and generation latency were unavailable. For a stronger trial, use unseen cases in separate sessions, neutral IDs, independent labels, repeated trials and recorded model settings.

Run `node experiments/dispatch/replay.mjs` to verify the recorded pair without a model. For the visual comparison run `node caseflip.mjs compare experiments/dispatch/case.json experiments/dispatch/control.json experiments/dispatch/guided.json`.
