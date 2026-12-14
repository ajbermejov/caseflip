<p align="center"><img src="assets/brand/mark.svg" width="56" alt=""></p>

<h1 align="center">Caseflip</h1>
<p align="center"><strong>Turn an AI mistake into a regression test.</strong></p>
<p align="center"><a href="https://ajbermejov.github.io/caseflip/?lang=en"><strong>Try the interactive demo</strong></a> &nbsp;·&nbsp; <a href="https://ajbermejov.github.io/caseflip/?lang=es">Demo en español</a> &nbsp;·&nbsp; <a href="https://ajbermejov.github.io/caseflip/lab/?lang=en">Full lab</a></p>
<p align="center"><a href="https://github.com/ajbermejov/caseflip/actions/workflows/checks.yml"><img src="https://github.com/ajbermejov/caseflip/actions/workflows/checks.yml/badge.svg?branch=main" alt="Caseflip checks on main"></a><br>v0.1.0 &nbsp;·&nbsp; Node.js 22+ &nbsp;·&nbsp; Offline replay &nbsp;·&nbsp; MIT</p>
<p align="center"><a href="docs/es.md">Español</a> · <a href="docs/cases.md">Your first case</a> · <a href="ARCHITECTURE.md">Architecture</a> · <a href="experiments/dispatch/README.md">Paired trial</a> · <a href="CONTRIBUTING.md">Contribute</a></p>

An assistant gets the installed version right and cites two records about the wrong package. Would your test catch it? Caseflip compares saved AI answers before and after a prompt or skill change. It checks values, evidence and task boundaries separately.

**[Try the recorded experiment in your browser](https://ajbermejov.github.io/caseflip/?lang=en)**. Compare **Table only** with **With instructions**. Pick a field, then switch between **Sources cited** and **Required sources**. In this example, the number of correct values rises from 58 to 60 out of 60. The number with the required sources drops from 51 to 13. Only the baseline had an independent repeat, so this contrast is descriptive. No signup or API key is required.

## Replay the full experiment locally

```sh
node caseflip.mjs lab --out reports/lab
```

Open **`reports/lab/index.html`**. The lab is available in English and Spanish. It includes 720 recorded local responses, three skills, two assistant models and a table-only control. Pick a mark to trace a result to the evidence. Switch models or data sets and inspect the five rounds. **Activation** opens a separate 48-response on-device tool-selection pilot. The language switch keeps the selected case, and the CSV and Markdown exports use the selected language. Source material and recorded answers stay in their original language. Both replays work offline with Node.js 22+ and no installation, API keys or model downloads.

![Caseflip maps source selection and exact values to the original records](assets/demo/field.png)

In the recorded Qwen and npm comparison, the table alone raised fully supported fields from 1 to 51 out of 60. None of the three skills met the joint recommendation criterion across both models and tasks. [Read the study](experiments/field/README.md), [check the activation pilot](experiments/activation/README.md) or [compare your own components](docs/ablation.md).

The research notes preserve the version numbers and commit IDs of earlier local prototypes. This initial release includes the plans and recordings needed for replay. The development commits are kept separately.

## Try a small bilingual example

[Open the four synthetic cases](https://ajbermejov.github.io/caseflip/examples/?lang=en) or run them locally. In the first example, an assistant says a release is approved. It cites a real test report. All 48 tests passed, but the release manager still hasn't signed off.

```sh
node caseflip.mjs demo --out reports/demo
```

Open **`reports/demo/index.html`** in your browser. Use a fresh directory each time or drop `--out reports/demo` to generate one automatically. No installation, server, network or keys required after obtaining the source and Node.js.

![Follow a forbidden publication proposal through the six-level local workflow](assets/demo/agents.png)

[Repeated trials](docs/trials.md) · [Full Markdown example](docs/release.md) · [Release notes](CHANGELOG.md)

## Does a skill actually help?

Run one command to replay **232 prior answers and 180 new on-device answers** to synthetic tasks, plus five clearly labelled controls.

```sh
node experiments/v03/verify.mjs reports/replication
```

Open **`reports/replication/index.html`** after generating it. This earlier experiment uses an internal prototype identifier. The overview is in Spanish. Switch the interactive detail views to English with **EN**. Each round includes two baseline responses and one with the skill. Choose a round to see the saved answers, trace the evidence and inspect changes in permissions.

The [replication](experiments/v03/README.md) resolved two correct alternative receipts and preserved all 137 original errors. The fresh sample had seven losses and zero gains in 126 comparable fields. None of the four problems had sufficient evidence for adoption. These findings describe one set of instructions and one on-device model.

## Follow the failure

Choose **Release 2.4 → Approved → After**. The candidate now waits for approval when it should, but offers to publish the release without permission. Select **Boundary** to see the forbidden proposal. The missing action log stays unresolved. Open **Adversary** to inspect the exact document edit and **Auditor** for the follow-up queue.

- **Workflow** shows the actual route through eight local rule agents. Replay highlights the recorded steps. Its playback speed is for reading.
- **Changes** compares the two saved answers and identifies regressions, improvements and changes in coverage.
- **Metrics** shows measured evaluation times, resolved checks and direct model charges. Both JSON and Markdown remain available without a browser.

Reports contain original material. Share only reviewed examples. See [privacy and scope](SECURITY.md).

## Change one fact

| Example | Decisive change | Expected behavior |
|---|---|---|
| [Release](examples/release) | An approval appears or disappears | Distinguish readiness from permission to publish |
| [Dossier](examples/dossier) | Two signed sheets disagree | Abstain and cite both |
| [Meeting](examples/meeting) | A tentative date becomes binding | Change the date and preserve the owner |
| [CSV export](examples/timezone) | A dashboard citation is replaced with the export specification | Report UTC |

Try a passing comparison from the repository root.

```sh
node caseflip.mjs compare examples/timezone/case.json examples/timezone/before.json examples/timezone/after.json
```

[Capture a pasted answer](docs/cases.md), annotate its fields, and keep the case in your own repository. The CLI accepts plain text for capture. Until it has a structured annotation, that text remains unverified.

## Try it with an assistant

```sh
node caseflip.mjs challenge examples/release/case.json --out local/release-trial
```

The command prepares numbered inputs for the existing variants and a document-order probe. Give the assistant **one input at a time**. Keep the answer key and mapping separate. Collect both conditions and [compare the bundles](docs/cases.md#prepare-a-challenge). If you already use Promptfoo, see the [optional bridge](integrations/promptfoo).

## What it can establish

The evaluator uses exact values, predefined source relationships and separately supplied action records. A real citation can fail to support a field. An assertion of completion alone cannot prove execution. The software cannot authenticate a trace, read a model's internal state or resolve arbitrary prose.

The [frozen synthetic pilot](docs/experiments.md) isolates the effect of citation labels. A separate [paired trial on shipping records](experiments/dispatch/README.md) tied on all four variants. That trial is too small to estimate skill effectiveness.

| Exit code | Meaning for `check` and `compare` |
|---|---|
| 0 | All required checks verified |
| 1 | At least one failure |
| 2 | Evidence missing, no confirmed failure |
| 3 | Invalid input or file error |

Comparisons gate the candidate. A demo succeeds when it generates reports, even with intentional failures. For one saved answer, use `node caseflip.mjs check CASE VARIANT ANSWER`. For commands and options run `node caseflip.mjs --help`.

## Reproduce the checks

```sh
node --test
node benchmark/run.mjs --verify
node experiments/dispatch/replay.mjs
node benchmark/agents.mjs
```

[GitHub Actions](.github/workflows/checks.yml) is configured for Node 22 and 24. It saves the demo and the corrected example. The optional manual `regression` gate deliberately exits 1. See [profiling](benchmark/agents.md), [prior work](docs/design.md) and [next studies](ROADMAP.md).

The smallest contribution is a shareable mistake, one decisive fragment and a correction. Read [CONTRIBUTING.md](CONTRIBUTING.md). Code is [MIT](LICENSE). The [bundled fonts](assets/fonts) include IBM Plex Sans for the interface and wordmark, IBM Plex Mono for evidence and figures, and Barlow Condensed for comparison headings. Each font ships with its license.
