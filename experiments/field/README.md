# Local assistant trial · Caseflip 0.1.0

Inspect 720 recorded completions from two small instruction models. Prompts ask about actual npm dependencies, installed versions and time zone records. The outcomes are local model generations. The tasks are controlled lookups on public facts. No customer data or usage logs are included.

## Replay offline

From the repository root with Node 22 or newer, run the following command using a fresh destination.

```sh
node experiments/field/render.mjs reports/field
```

Open `reports/field/index.html` in a browser. Switch between English and Spanish with **ES** or **EN**. Click a mark and choose **Original answer** to inspect original answers, source IDs, seeds and timing across all six conditions. Choose **Dimensions** and then **Full report** for the five-round study. Its Skill column means the selected condition, including the table-only control. The underlying reports are available as JSON and Markdown. Use `node --test` to verify the recordings, input hashes, counterexamples and the existing test suite. No network, server, libraries, credentials or model downloads are needed for replay. Report timings inside the Caseflip agent views measure local evaluation. The top-level summary separately reports generation times.

The [pre-generation plan](PLAN.md) is in revision `d897066`. [plan.json](plan.json) includes the case specifications, labels, generation settings, exact grammar and dispatch order. Recompute the job prompts using `prompt(job)` from [design.mjs](design.mjs). No expected answers are sent to the model. The indexed conditions provide a local transformation of the full input without selecting a target. Both new skill packages live under [skills](skills). The general [evidence-check](../../skills/evidence-check) is unchanged.

* [q.jsonl](q.jsonl) and [s.jsonl](s.jsonl) preserve the response strings as received. Rows are appended in completion order. Join by job ID. SHA-256 digests are in [receipts.json](receipts.json).
* The [reference calculation](reference.mjs) follows the entity and key in the displayed documents. It checks values, exact ID sets and format separately from the study engine. It shares an author with the cases. Agreement validates implementation against these rules, not general semantic accuracy.
* The [secondary diagnostic](DIAGNOSTIC.md) was fixed at `aa2d2b7` after an isolated layout fixture exposed the missing citation behavior, before scoring the two actual recordings. It cannot change a v0.3.0 decision. The fixture is absent from both recordings.
* The [public facts](facts.json) are a projection of scalar package metadata from the Node 24.14.0 distribution of npm 11.9.0, plus the public-domain zone.tab and iso3166.tab from IANA tzdb 2026f on the collection machine. The first entry in each group is the question target. [capture.mjs](capture.mjs) can recreate this snapshot on the matching installation using a new output file argument. Other installations may differ. The frozen snapshot is sufficient for replay.

## Optional new generation

This is separate from replay. The recorded runs used an Apple silicon Mac, Node 24.14.0 and [llama.cpp b13263](https://github.com/ggml-org/llama.cpp/releases/tag/b13263) with the macOS ARM64 archive SHA-256 `e75a86a80bed55dc6b0e3cc21b9a49a6afebe5d44c05b80e6484750d85f121db`. Obtain the Q4_K_M weights separately from [Qwen2.5 1.5B Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9) and [SmolLM2 1.7B Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-1.7B-Instruct-GGUF/tree/2d4a76a30b4af41ecd395c35725ac11688d4cfe4). The exact filenames and SHA-256 values are in `plan.json` under `modelInfo`. No model binaries are bundled.

For a fresh experiment, set `LLAMA_SERVER` to the executable and `WEIGHTS` to the folder containing both verified model files. The following example uses a private socket directory and sequential servers, with three independent requests per model in flight. Use a short socket path. Stop each server when finished. Do not mix recordings from different model builds.

```sh
mkdir -p local
mkdir local/field-new
SOCKETS=$(mktemp -d /tmp/caseflip.XXXXXXXX)
run_local_trial() (
  set -eu
  model="$1"
  file="$2"
  sock="$SOCKETS/$model.sock"
  "$LLAMA_SERVER" -m "$WEIGHTS/$file" --alias "$model" --host "$sock" \
    --offline --no-webui --no-slots --parallel 3 -c 8192 -t 4 --cache-ram 0 &
  pid=$!
  trap 'kill "$pid" 2>/dev/null || true' EXIT
  until test -S "$sock"; do kill -0 "$pid"; sleep 1; done
  node experiments/field/collect.mjs "$model" "$sock" --smoke
  node experiments/field/collect.mjs "$model" "$sock" "local/field-new/$model.jsonl"
)
run_local_trial q qwen2.5-1.5b-instruct-q4_k_m.gguf
run_local_trial s smollm2-1.7b-instruct-q4_k_m.gguf
node experiments/field/render.mjs reports/new-field local/field-new
```

The local collector validates the plan and all prompt digests. It resumes existing recordings by skipping completed IDs. Rerun a single interrupted function with its original arguments to resume. Seed matching reduces one source of variation. Parallel scheduling, hardware and model builds can change new generations. An independent repeat of the baseline estimates observed variation. Neither the five repeats nor the two fields are independent samples of new cases.

For optional view tests, provide Playwright, set `CHROME_BIN` to a local Chromium executable and run `node experiments/field/browser-smoke.cjs reports/field`. No browser is required for the CLI tests.

## First release replay

The internal prototype used the working name 0.3.0. All original job IDs, seeds and output strings are preserved. [Archived decisions](baseline.json) are bound to recording digests. Prototype revision IDs below identify local development snapshots. The protocol and all replay inputs are included here.

Caseflip 0.1.0 resolves mandatory citation omissions as failures. All field scores are unchanged. The 12 skill comparisons now return inconclusive. The additional table-only control passes the joint gate for Qwen on npm only. Value-only accuracy shows improvement without losses for index-joins on Qwen with npm and SmolLM2 with IANA. An independent [activation pilot](../activation/README.md) records real tool invocations.

## Historical prototype result

All 720 outputs were schema-valid and untruncated. The two field scorers agreed on 1,440 field decisions. Each condition below uses the same 240 field positions. Fields and repeated answers within a case are related. Values are exact strings and verified fields also require the exact source IDs.

| Condition | Exact values | Verified fields | Fully verified answers out of 120 |
|---|---:|---:|---:|
| Base | 120 | 1 | 0 |
| Baseline repeat | 118 | 6 | 0 |
| evidence-check | 106 | 12 | 0 |
| trace-joins | 113 | 9 | 0 |
| index-joins | 195 | 16 | 6 |
| Index alone | 153 | 51 | 22 |

**No skill met the primary endpoint.** All 12 skill comparisons and the four control comparisons returned insufficient evidence. Of the 1,440 fields, 1,163 had no citations. Of 805 correct values, 710 lacked the required support. A citation omission fails the field and the unresolved support prevents a study decision. This also suppresses a strong local gain for the table-only control on Qwen and npm, from 1 to 51 verified fields out of 60 with no losses. That control alone would clear the alternate sensitivity calculation. None of the three skills would.

The secondary signal was consistent for data extraction. With index-joins, correct values increased in all eight model × task × split blocks and 19 of 20 model × task × round comparisons, with one tie. The gains were 79 newly correct fields against four lost fields. On Qwen and npm, adding the skill text to the table reduced verified fields from 51 to 13, even as value accuracy rose from 58 to 60. That loss did not replicate across other settings. The data support separating extraction from evidence quality. They cannot establish better overall task reliability, behavior with free-form output, automatic skill selection or transfer to other assistants.

Recorded activity covered 275.2 s for Qwen and 444.3 s for SmolLM2, excluding a gap of 951.3 s between completed request intervals on SmolLM2. During the gap three requests were cancelled. Only their unfinished IDs were retried, without changing settings. Execution used local processes and no paid inference service.

A useful follow-up would freeze a new, independently checked set of non-tabular cases. Include unanswerable questions, contradictory records and a worked example demonstrating the citation schema. Report value, support and format separately. Repeat with different source reviewers and test discovery of native skill files in additional environments.
