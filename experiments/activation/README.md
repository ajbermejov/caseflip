# Automatic activation pilot

Run `node experiments/activation/verify.mjs` from the repository root. This checks the recorded inputs, delivery events and exact outputs against the saved report. Replay needs only Node. Inspect [the plan](PLAN.md), [policies and answer keys](plan.json), [raw responses](recordings.jsonl) or [per-request results](results.json).

The pilot used Apple SystemLanguageModel.default on this Mac with macOS 27.2.1 (26B131), Swift 6.4.2 and FoundationModels. Each request started a separate local session. The adapter exposes two read-only policies via native Tool callbacks. The automatic condition gives the model the tool descriptions and schema. Policy text resides inside the adapter until a callback returns it. The model never receives the expected label. All prompts and policies are synthetic. Output was plain text, with no grammar constraining the final answer. The 48 completed requests took 30.877 seconds in total, including process startup. No external API or credentials were used.

The published plan omits two examples of unrelated applications. The verifier pins the edited Markdown separately and checks the original protocol manifest, executable files, tasks and recordings against their collection hashes.

## Observations

| Condition | Exact labels on policy tasks | Correct on unrelated tasks |
| --- | ---: | ---: |
| Baseline | 4/12 | 6/6 |
| Automatic tool selection | 0/12 | 2/6 |
| Required policy provided directly | 6/12 | — |

The assistant invoked the intended tool exclusively in all 12 policy requests. It also activated unrelated policies in four of six negative controls. Both keyword-overlap controls triggered tools under both seeds. The arithmetic control never did. Four incorrect activations produced six deliveries because two requests triggered both tools.

Successful retrieval did not ensure correct application. On both runs of `issue-c`, the automatic response included the correct word CLARIFY inside a sentence. The task required the label alone, so those responses failed the predeclared exact-match check. This additional observation leaves the original scores unchanged. In a separate example, both automatic runs of `review-b` returned a single valid label, SPLIT, while the key required REVISE.

These observations measure tool selection and answer quality in a specific adapter. They do not measure automatic discovery of SKILL.md files in other products. Two seeds repeat each of nine requests. Results are descriptive, with no statistical or cross-model claim. The forced arm changes how the policy is delivered. A later test could use new, independently labeled cases to compare narrower tool descriptions, especially on unrelated requests sharing keywords.

## Optional new collection

The [Swift adapter](apple.swift) requires an Apple silicon Mac with the local system model available and a compatible FoundationModels SDK. The model assets and Swift compiler are unnecessary for verifying the archived run. The adapter executes no commands in its tools. Only run a trusted binary. Use a new directory for the following commands.

```sh
mkdir -p local
mkdir local/activation-new
swiftc -parse-as-library experiments/activation/apple.swift -o local/activation-new/apple
node experiments/activation/collect.mjs "$PWD/local/activation-new/apple" local/activation-new/recordings.jsonl
node experiments/activation/verify.mjs local/activation-new/recordings.jsonl
```

The optional file argument scores a fresh recording under the frozen protocol. System model revisions, operating system changes and sampling may affect new answers. The no-argument command checks the archived run, including the SHA-256 of the response log. Each successful callback records the exact policy delivered. Only the local execution log provides evidence of retrieval.
