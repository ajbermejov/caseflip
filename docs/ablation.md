# Find the contribution of a skill component

Change one part at a time. For a lookup skill that includes a prepared table and written instructions, collect the same questions in four conditions.

| Condition | Declared components | What comparison it adds |
|---|---|---|
| Baseline | `[]` | Shared control |
| Table | `["table"]` | Effect of preparing the table |
| Text | `["instructions"]` | Effect of the instructions alone |
| Combined | `["table","instructions"]` | Effect of each part in the presence of the other |

Use precisely the same component in each condition that includes it. If the text changes to accommodate the table, give it a separate ID. Caseflip finds all observed pairs that differ by adding exactly one component. It keeps interactions visible by reporting each context separately.

## Run the small example

```sh
node caseflip.mjs ablate examples/ablation/case.json examples/ablation/design.json --out reports/components --lang es
```

Open `reports/components/index.html` or read `ablation.md` and `ablation.json` in the same folder. Use a fresh directory for each run. All scoring is local.

The [synthetic example](../examples/ablation/design.json) uses one round and two handoffs. Adding `concise` on top of `handoff-rule` recovers one correct owner and loses both citations. Verified fields drop from one to zero. There is no independent repeat of the `signed` condition, so this is a descriptive difference. To isolate the effect of the handoff rule under a brevity instruction, add a condition containing only `concise`. The report lists this missing comparison.

## Build a design from saved responses

Start from an ordinary [case](cases.md). Freeze the case, variants, components and evaluation criteria before collecting answers. Record the model revision, generation options, tool versions and any formatting constraints in a configuration manifest. Randomize dispatch, use separate conversations and retain original outputs, prompts and run logs. Only the declared components should vary.

To calculate `caseHash` from the repository root, replace the example path as needed.

```sh
node --input-type=module -e "import {fingerprint} from './src/repeat.mjs'; import {load} from './src/examples.mjs'; console.log(fingerprint(load('examples/ablation/case.json')))"
```

| JSON key | Meaning |
|---|---|
| `caseId`, `caseHash` | The case ID and SHA-256 of `JSON.stringify` on the parsed case. Key order matters. |
| `synthetic` | Boolean. Use `true` for fixtures. Keep them separate from real recordings. |
| `conditions` | At least two conditions with unique IDs and unique component sets. |
| `conditions[].id`, `components` | A condition ID and an array of distinct component IDs. Identifiers start with a letter and use ASCII letters, digits, hyphens and underscores, up to 80 characters. Order within a set is immaterial. |
| `model`, `configuration` | Nonempty strings on each condition. All must match within a design. A configuration digest is useful for detecting drift. Use a separate design for another model or configuration. |
| `rounds` | Array of 1–100 runs per condition. Match the same integer round IDs from 1 through N, in any array order. |
| `repeat` | Optional array on a condition. Repeat that exact condition independently across all rounds and variants to measure its variation when it serves as the control. |
| `id`, `answers`, `seeds` | Each run stores its integer ID, a bundle of original responses and a bundle of nonnegative integer seeds. Each bundle contains every variant exactly once. Keep broken responses as raw strings. |
| `traces` | Optional per-run map of independent [action traces](cases.md) keyed by variant. A claim inside a response does not constitute a trace. |

Match seeds between conditions for the same variant and round. Use fresh seeds across rounds for each variant and separate seeds for that condition's repeat. This interface is for recorded seeded studies. If the runner cannot expose seeds, use [ordinary studies](trials.md) and disclose the pairing limitation. Never invent seeds.

## Interpret the results

- **With a control repeat**, the usual three-arm study measures variation for that exact control. The joint decision requires sufficient observations, coverage and breadth. The separate signals describe exact values, annotated source sets and observable compliance. A single dimension cannot approve a skill.
- **Without a control repeat**, the two-arm comparison reports gains and losses with `descriptive` status. Noise and repeat counts are `null`. A confirmed forbidden action still blocks the candidate. A repeat collected for a different control cannot supply its variation.
- **When a component changes alongside another**, `unisolated` identifies the missing control by its required components. A bundled improvement does not assign individual credit.
- **Coverage differs by measure.** Each field or answer must be scorable in every arm of that comparison. Unknown observations are excluded from that measure. Read the matched denominator before interpreting a zero. The JSON includes each round and individual matched statuses.

A positive effect may depend on the task, component context or model. Comparisons can share answers and should not be pooled as independent evidence. Matching IDs and configuration declarations cannot authenticate an experiment or prove automatic activation. Review the saved prompts and traces before making a deployment decision.
