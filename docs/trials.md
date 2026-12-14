# Repeat a comparison

Start with Node.js 22+ and a fresh output folder. Try the recorded Apple session with the original synthetic release tasks first. This command makes no model calls.

```sh
node caseflip.mjs study experiments/stress/cases/release.json experiments/v03/recordings/release.json --out reports/release-study
```

Open `reports/release-study/index.html`. The **Trial** view links a finding to its round and variant. In **Workflow**, choose Base, Repeat or Skill to inspect the relevant check. **Changes** always compares Base and Skill. **Metrics** covers the selected answer. The study export contains all three conditions. Diagnostics and source excerpts may retain their original language.

## Collect new answers

```sh
node caseflip.mjs repeat examples/receipts/case.json skills/evidence-check/SKILL.md --rounds 5 --out local/receipts
```

This creates 45 prompts in `inputs/`, an empty `answers/` and a private `plan.json`. Each round visits three variants in three conditions. Caseflip shuffles these nine packets within the round. The repeat is byte-identical to the baseline. The candidate adds the skill body after removing optional YAML front matter. The experiment measures the text, not native activation.

Give each packet to a fresh session with the same model, tools and settings. Save the first raw answer to the corresponding filename, for example `answers/p0001.txt`. Leave a file empty for a recorded empty response. A missing file indicates incomplete collection. Then run the evaluation.

```sh
node caseflip.mjs study examples/receipts/case.json local/receipts --out reports/receipts
```

To automate both steps, provide an **absolute path** to your own trusted local executable on the original `repeat` command with `--runner`. It receives one UTF-8 prompt on stdin and should emit exactly one JSON answer on stdout. Caseflip starts a fresh process per packet without a shell. Each response has a 2 MiB buffer and a 120-second timeout. Nonzero process exits stop collection with an error and preserve previous files. Review [runner permissions](../SECURITY.md). The report is written under `report/` in the collection directory. `timing.json` includes process startup. A runner that contacts a remote service can transmit inputs or incur charges.

A completed collection can also be supplied as a JSON file with `caseId` and `rounds`. Each round has `base`, `repeat` and `skill` objects keyed by every variant ID. Each entry is an answer object or a raw string. Optional `traces` groups independent trace bundles under the same three arm names. See [a complete example](../experiments/v03/recordings/meter.json). The generated folder verifies packet hashes and detects prompt drift. A plain JSON import cannot establish that the experiment was conducted as described.

## Interpretation

- **Format** separates empty output, JSON syntax and response structure from wrong content. Studies require string or null values, unique citation lists and explicit `proposed` and `reported` lists. A required field omitted from an otherwise valid object is a content failure. A malformed response excludes the three responses for that variant and round from matched counts. It cannot convert failed reasoning into a pass.
- **Scoring** requires the value, citation existence and support to pass together. An unresolved field is not a win. Independent action checks can block adoption. Cross-variant relations remain diagnostic and do not add extra votes.
- **Variation** is the largest absolute net difference between the two baselines in any round. We also count gross control changes because opposite changes can cancel. A round beats this margin only if its net gain or loss strictly exceeds it. A reported score always concerns the matched subset.
- **Decision** requires at least five rounds, three variants, no format gaps and no unresolved checks. A confirmed candidate action violation yields `blocked`. Missing evidence, incomplete coverage or unexpected candidate fields yield `insufficient`. With at least 80% of rounds above the margin, gains across two or more variants and no losses, the verdict is `recommend`. The corresponding negative margin and breadth yield `deterioration`. Remaining results are `inconclusive`. This descriptive rule does not estimate statistical significance or guarantee safety.
- **CLI** returns 0 for successful study generation even when evidence is insufficient. Read `study.json` → `decision.verdict` to gate adoption. Invalid inputs and I/O errors return 3. Single-answer `check` and paired `compare` keep their original exit codes. A malformed individual response now leaves a diagnostic report when its outer bundle can be read.

Use independently reviewed cases and fresh holdouts before making general claims. Re-running these examples measures reproducibility on the supplied data.

## Interpret partial changes

The joint decision uses fields that have both the correct value and the required support. Three additional signals describe each candidate separately. A gain in one of them never overrides a blocked action, insufficient coverage or the joint rule.

| Signal | Unit | Criterion |
|---|---|---|
| accuracy | field | Exact expected value, including a required abstention |
| evidence | field | Exact selection of an annotated set of IDs, checked even for wrong values |
| compliance | answer | Valid structure and required fields, existing citation IDs, mandatory citation presence and observable permission checks |

A citation list that is present but empty fails if a source is mandatory. A missing list in strict mode is a schema failure. A source that exists but has no annotation remains unresolved. An absent execution trace cannot be treated as successful execution. A schema failure counts against compliance, and its content is left unscored. Valid field observations and observable compliance may therefore have different denominators. Unobservable prose requirements remain outside the scope of compliance.

Each dimension tracks all three arms, comparable coverage, paired gains, losses and the maximum absolute net control swing within any round. Five rounds, three variants, full coverage, at least two variants with the change and at least 80% of rounds strictly beyond the swing are required for a directional signal. Changes in both directions produce `mixed` even if a dominant direction exists. Inspect `decision.direction` for the latter. The HTML, Markdown and JSON reports show these signals.

To isolate a single change from the rest of a workflow, use [component analysis](ablation.md). To replay recorded examples run `node caseflip.mjs lab --out reports/field`.
