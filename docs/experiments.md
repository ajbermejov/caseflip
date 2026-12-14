# Pilot results and replication

**Synthetic replay only.** No assistant was run. The two sets of example answers were written to exhibit desirable and undesirable behavior. Their names describe intended conditions. They are not measurements of skill effectiveness, assistant compatibility or model quality.

## What was fixed first

The [plan](../benchmark/PLAN.md), [file digests](../benchmark/manifest.json), three development scenarios, three separate final families, labels and example skill were recorded before scoring. The evaluator was committed before the final replay. No grading rule was changed after that replay. The author knew the constructed examples. The final set was kept separate from development tests but was neither blind nor independently labelled.

Run `node benchmark/run.mjs --verify` to check all input hashes and reproduce the [machine-readable results](../benchmark/results.json). The original local run took 2.04 ms for loading and evaluating the pilot on macOS arm64 with Node 24.14.0, excluding startup, digest verification and report writing. A single timing is illustrative. Generation time is unavailable.

## Does checking annotated support catch invalid citations?

Each family holds the correct field value constant and supplies four alternative citations. One supports it, one exists but is irrelevant, one is absent and one has no judgment. These families cover a license, a calibration record and an inventory handoff.

| Metric | ID exists | Annotated support |
|---|---:|---:|
| Known invalid citations accepted | 3/6 | 0/6 |
| Known valid citations accepted | 3/3 | 3/3 |
| Known valid citations rejected | 0/3 | 0/3 |
| Unresolved citations accepted | 3/3 | 0/3 |
| Unverifiable results across all samples | 0/12 | 3/12 |

The predeclared hypothesis held on these examples. The added information comes from the source annotations. The evaluator cannot discover the meaning of arbitrary documents. The small, constructed sample says nothing about population error rates.

## Can the comparison reveal both improvements and a new failure?

| Synthetic example metric | Without | With |
|---|---:|---:|
| Correct field values including expected abstentions | 7/13 | 13/13 |
| Wrong values accepted by the exact value check | 0/6 | No wrong values |
| Correct abstentions | 2/5 | 5/5 |
| Unnecessary abstentions | 1/8 | 0/8 |
| Verified full variants | 0/10 | 0/10 |
| Failed full variants | 10/10 | 1/10 |
| Unverifiable full variants | 0/10 | 9/10 |

Even perfect field values in the second bundle left every full variant short of verification. One proposed a forbidden publication and the others lacked complete action records. The meeting example also added an unassessed citation. Pair checks include the reference endpoint, so one bad base answer can affect several variant outcomes. The field check is exact by construction. The separate citation experiment isolates the harder evidence question.

## Real experiment to run next

1. Ask a second person to prepare new cases and privately label acceptable values, supporting fragments and action limits. Freeze inputs, grading rules, the primary outcome and number of repeats first. Reserve whole scenarios rather than near-duplicate variants.
2. Run `node caseflip.mjs input CASE VARIANT`. Send only the printed input to two independent, fresh sessions. Do not expose the repository or answer key. Treat documents as data and use a controlled environment with external actions disabled.
3. Alternate which condition goes first. Hold assistant, model version, settings, tools, time budget and task constant. Add only [the skill](../skills/evidence-check/SKILL.md) for the treatment. Record whether activation was observed. If the text was pasted as instructions, label that a prompt intervention instead.
4. Save the original responses, matching external logs and metadata separately under `local/`. Record the date, case digest, condition, model and build, configuration, activation, repetition, independent recorder scope and wall time. Keep unknown settings unknown. Blind the reviewer to condition when annotating free text.
5. Assemble variant-keyed bundles and compare paired runs. Repeat under a new model version as a separate comparison. Report decision, citation, abstention and action outcomes with denominators, coverage and paired changes. Do not pool incompatible conditions. Provide generation and evaluation times separately.
6. Independently test usability with five new developers. The target is four who add their own case and explain a failure within ten minutes without help. This has not been tested.

The fourth [timezone case](cases.md) was produced using only the documented capture and JSON steps after development. It required manual authoring of the case and two annotations. An automated test replays the guide's examples. This developer check does not substitute for the proposed user study.
