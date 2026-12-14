<p align="center"><img src="assets/brand/mark.svg" width="56" alt=""></p>

<h1 align="center">Caseflip</h1>
<p align="center"><strong>Unit tests for AI answers.</strong></p>
<p align="center"><a href="https://ajbermejov.github.io/caseflip/?lang=en"><strong>Try the live example</strong></a> &nbsp;·&nbsp; <a href="https://ajbermejov.github.io/caseflip/?lang=es">Demo en español</a></p>
<p align="center"><a href="https://github.com/ajbermejov/caseflip/actions/workflows/checks.yml"><img src="https://github.com/ajbermejov/caseflip/actions/workflows/checks.yml/badge.svg?branch=main" alt="Caseflip checks on main"></a><br>v0.2.1 &nbsp;·&nbsp; Node.js 22+ &nbsp;·&nbsp; Offline replay &nbsp;·&nbsp; MIT</p>
<p align="center"><a href="docs/es.md">Español</a> · <a href="docs/cases.md">Your first case</a> · <a href="ARCHITECTURE.md">Architecture</a> · <a href="experiments/dispatch/README.md">Paired trial</a> · <a href="CONTRIBUTING.md">Contribute</a></p>

**Did your prompt or agent skill improve?** Compare two saved answers. Check exact values, required citations and action limits separately. Run the same test locally or in a pull request.

**Try it now.** Both answers in the [editable CSV example](https://ajbermejov.github.io/caseflip/?lang=en) say `UTC`. Only one cites the export specification. Select **Fix B** to see how a single citation changes the verdict. The **RAG** and **Agents** tabs cover a misleading document and a forbidden proposal. These examples are synthetic.

[![Both answers say UTC. Fix B replaces the dashboard citation with the CSV specification, so both answers pass.](assets/demo/quick-en.gif)](https://ajbermejov.github.io/caseflip/?lang=en)

[Test your own case](https://ajbermejov.github.io/caseflip/?lang=en#case) · [Find a first issue](https://github.com/ajbermejov/caseflip/contribute)

## Test your own answer

1. Open [My case](https://ajbermejov.github.io/caseflip/?lang=en#case). Enter a question, one expected value, the supporting excerpt and the value returned by your assistant. Choose what it cited. Optionally add an earlier answer.
2. Select **Run test**. Inspect the result, then download the ZIP before leaving the page. The form stays in your tab. The ZIP contains your text.
3. Extract the ZIP into your project. With Node.js 22 or later, run the following command at the project root.

```sh
node caseflip-check/run.mjs
```

Update `after.json` with the next answer using the same structure. You decide which source supports the field. The engine compares exact values and annotated document IDs. An omitted required citation fails. A different, unreviewed document needs review. Free-form prose requires annotation.

[Use it in my project](https://ajbermejov.github.io/caseflip/?lang=en#project) · [Optional GitHub Actions example](starter/caseflip.yml.example) · [Portable test guide](starter/README.md) · [Create a multi-field case](docs/cases.md)

To run the new interface entirely offline from this checkout, use `node scripts/build-pages.mjs local/site` with a fresh destination and open `local/site/index.html`. No dependencies, server or credentials required.

## Inspect a recorded comparison

[Inspect the npm trial](https://ajbermejov.github.io/caseflip/study.html?lang=en) · [Ensayo en español](https://ajbermejov.github.io/caseflip/study.html?lang=es) · [Full lab](https://ajbermejov.github.io/caseflip/lab/?lang=en)

In **field 36** (`ssri`, installed version, round 1), switch between **Sources cited** and **Required sources**. Both answers give `7.1.2`, but **Table only** cites B and D (both about `read`) and **With instructions** gives no citations. In this trial, C shows that `ssri` requests `minipass` in the range `^7.0.3`, and A confirms the installed version `7.1.2`.

| Same 60 fields, Qwen2.5 1.5B on npm dependencies | Table only | With instructions |
|---|---:|---:|
| Correct value | 58 | 60 |
| Correct value **and** required sources | 51 | 13 |

With instructions, the model got two more values right but produced 38 fewer fields with both the right value and the required sources. Only the baseline had an independent repeat, so this comparison is descriptive.

**First contribution?** [Find an open task](https://github.com/ajbermejov/caseflip/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) or [propose a small example](https://github.com/ajbermejov/caseflip/issues/new?template=example.yml). English and Spanish are welcome.

If Caseflip helped you catch a regression, consider starring [the repository](https://github.com/ajbermejov/caseflip).

## Replay the full experiment locally

With Git and Node.js 22 or later, run the following commands. If you already have the source, run just the last line from the project root. Choose a fresh output directory for each replay.

```sh
git clone https://github.com/ajbermejov/caseflip.git
cd caseflip
node caseflip.mjs lab --out reports/lab
```

Open **`reports/lab/index.html`**. To reproduce the table above, choose **Qwen2.5 1.5B** and **npm dependencies**, open **Components** and select **Table only → index-joins**. Pick a mark to inspect the evidence.

The lab includes 720 recorded responses, three skills, two models and a table-only control. **Activation** opens a separate 48-response tool-selection pilot. Switch between English and Spanish without losing the selected case. CSV and Markdown exports follow the selected language. Source material and saved answers keep their original wording. Both replays work offline without installing packages or downloading models.

![Caseflip maps source selection and exact values to the original records](assets/demo/field.png)

In the recorded Qwen and npm comparison, the table alone raised fully supported fields from 1 to 51 out of 60. None of the three skills met the joint recommendation criterion across both models and tasks. [Read the study](experiments/field/README.md), [check the activation pilot](experiments/activation/README.md) or [compare your own components](docs/ablation.md).

The research notes preserve the version numbers and commit IDs of earlier local prototypes. The repository includes the plans and recordings needed for replay. The development commits are kept separately.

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
