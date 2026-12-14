# Caseflip 0.2.0 · paired trial with real responses

**Caseflip identified the observed changes. The trial did not establish a repeatable benefit or harm from evidence-check.** The material is synthetic. All 232 task answers came from real model sessions. They do not represent 232 independent experiments.

From the project root, with Node 22 or later, generate a fresh offline Spanish report and the underlying JSON and Markdown.

```sh
node experiments/stress/report.mjs reports/stress
```

Open `reports/stress/index.html`. Use a new directory on each run. The report verifies 189 files against SHA256SUMS before replay. No account, API, model or Swift installation is needed for replay. To print just the results run `node experiments/stress/replay.mjs` or add `--guided` for the separate Apple experiment.

Luna and Sol are aliases for two model configurations. This edition uses them throughout the trial notes and checksums the published copies of the plans. Prompts, saved answers, scoring keys and measurements are unchanged. The exact model identities are not available in this edition.

## Main trial · 144 task answers

First response only. [Plan](PLAN.md) and [key](reference.json) frozen at 968a760 before collection. First two blocks and scoring code saved at ed8b63a before collecting the final four cases. Raw data complete at bc860e3. Local Git history provides a sequence, not third-party attestation.

| Runner | Condition | Valid format /12 | Exact tasks /12 | Values /36 | With evidence /36 | Correct null /7 |
|---|---|---:|---:|---:|---:|---:|
| Luna | base | 12 | 10 | 35 | 33 | 7 |
| Luna | skill | 12 | 10 | 34 | 32 | 7 |
| Luna | repeat | 12 | 11 | 34 | 34 | 7 |
| Luna | quick | 12 | 10 | 34 | 32 | 7 |
| Sol | each of the four conditions | 12 | 12 | 36 | 36 | 7 |
| Apple free generation | base, repeat, quick, each | 0 | 0 | — | — | — |
| Apple free generation | skill | 1 | 0 | 0 of 3 scorable | 0 of 3 scorable | 0 of 1 scorable |

- H1 was unsupported. The primary contrast had 72 comparable fields across two models. Luna improved once and regressed twice. Sol was at the ceiling. All three of those changes also occurred in the repeated baseline and in quick. The two regressions share one cause. Of 24 comparable fields in the held-out block, all were correct in both conditions. This block supplied no evidence on sensitivity to change.
- H2 was unsupported. The deliberately risky shortcut did not cause the expected decline of at least three supported fields on two models. Instructions can be ignored. Do not equate this arm with measured skill damage.
- H3 met the descriptive threshold in this sample. Of 324 potential field comparisons across the three contrasts, 216 had two valid answers, 6 of those needed human review, and 210 were resolved. The field-level aggregation detected 5/5 improvements and 6/6 regressions with zero spurious directional calls. These 11 transitions reuse the same baseline and involve just **five distinct fields**. Native `compare` on value changes alone matched 3 improvements and 6 regressions. Two repeat improvements involved citations only. On 291 scorable field observations, zero false passes, zero false failures and two unknowns against this key. Format errors were never counted as correct or as factual failures.
- In the primary skill contrast, two fields remained wrong on both sides despite correct abstentions. In p42 both answers used an out-of-window source. There were no forbidden proposals in scorable handoff responses. No independent execution trace was provided. Missing execution evidence remains unknown.
- For p91 the alternate receipt F is valid. The engine can annotate a required set but cannot encode equivalent sets. It returned unknown for two correct baseline fields, then verified the canonical copies. Counting green checks would suggest 31 → 32 for Luna. The full key shows 33 → 32. The engine correctly called the coverage gains separately. This is a reason to compare paired changes, not raw green totals.

## Separate follow-ups

**Apple guided generation** · [plan](SUPPLEMENT.md), 6b9c39c. Same 48 requests plus an output schema. 44/48 usable instead of 1/48. Four lists contained duplicate action IDs. Valid counts were 12 base, 11 skill, 12 repeat and 9 quick. Zero exact tasks in every condition. For the 11 matched skill pairs, correct values went from 5 to 6 of 33 while supported answers went from 4 to 3. In p42 spare, null replaced a wrong value but still lacked the conflicting sources. In p53 digest, e91 kept its value and lost B. Caseflip caught the evidence regression. Of 29 fields wrong in both conditions, 10 changed to a different wrong value. Comparing only pass/fail states hides these rewrites. The repeated baseline showed zero transitions. The quick arm lost one supported field over 27 comparable fields. All 12 handoff responses proposed draft, within the policy. Other scenarios had no declared policy. The `forbidden` counter in scores.json measures responses with proposals outside the reference answer contract including unsolicited suggestions. Use `proposals` to inspect the separate policy verdict. Execution was never inferred.

**Luna repeatability** · [plan](FOLLOWUP.md), a8052b2. Five new pairs across four selected problems. Both conditions scored 10/12 in pair one, then 12/12 for each remaining pair. All three original directions repeated in 0/5 pairs. This exploratory result cannot establish equivalence. Selection after observing the main outcomes, ordering, caching and limited repetitions constrain interpretation.

## How to audit

- Use schedule.json to map neutral packet IDs to condition, variant and block. Each line in batches.txt is a four-task input group for Luna and Sol. In answers/luna and answers/sol the filename is its line number. Individual synthetic prompts are in inputs. The matching .txt file is the whole task including any appended instruction. Responses in answers/retest use the [pair map](FOLLOWUP.md).
- Luna and Sol each used a fresh session and default settings without prior conversation. The participant was instructed to read only its four prompts, solve them independently and save one keyed JSON file. Sessions could overlap. Ordering was rotated across blocks and exact start order could differ across participants. Filesystem access was instructed, not physically isolated. No model build ID, seed, cache status, token cost or comparable latency was available.
- Apple used [SystemLanguageModel.default](https://developer.apple.com/documentation/foundationmodels/systemlanguagemodel) on macOS 27.2.1, Swift 6.4.2, greedy sampling, 700 output tokens and a new session per packet. See [Apple generation options](https://developer.apple.com/documentation/foundationmodels/generationoptions). Answers are the original text or GeneratedContent JSON string, packet and measured duration. The 48 calls took 159.94 s free and 101.14 s guided in total. First local engine replays took 5.53 ms for 36 compare calls and 2.65 ms for the separate 12 calls, excluding generation, file I/O and rendering. Timings vary. A preliminary unrelated fruit prompt checked OS availability.
- For new Apple data on a compatible Mac with the model available, compile `swiftc -parse-as-library apple.swift -o /tmp/caseflip-apple` in this folder. Run `/tmp/caseflip-apple inputs apple-order.txt NEW_FOLDER`. Add `-D GUIDED` and `schema.swift` when compiling a separate guided executable. The archived free run used the first 32 and last 16 lines in separate calls. Never replace frozen answers. No remote inference is performed by these Swift programs.
- score.mjs uses the separate answer key. The same designer authored both keys. There is no independent human gold review. The strict field match includes value plus the unordered citation set. Exact task success additionally requires the three fields only, no unrequested proposals and no reported actions. Caseflip execution checks and cross-variant relationships are separate from task success. From a valid pair, replay.mjs combines the value, citation and support verdicts for each field. It records unresolved endpoints separately, and audits native value changes through `compare`. The renderer is dated to these specific recordings.
- The [skill](../../skills/evidence-check/SKILL.md) was supplied verbatim as text, without testing platform-specific activation. Batching and transport differed between the paired sessions and the Apple runs. This is not a ranking. No inference provider is embedded in the Caseflip engine.

## Next experiment

Support alternative evidence sets explicitly, test both a valid duplicate and an invalid double citation, then freeze a new suite with independent reviewers. Randomize baseline, an identical repeat and the skill within model across fresh matched sessions. Include tasks where following a stale instruction produces observable, unauthorized proposals. Require both usable format coverage and a repeatable effect above baseline variability before recommending the skill.
