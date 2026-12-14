# Turn a failure into a case

Run commands from the repository root with Node.js 22 or later. These examples use a POSIX shell. Pick a **new folder** for each capture. Remove private details first. Both Markdown and JSON reports may contain the original text.

## 1 · Keep the mistake

```sh
printf '%s\n' 'The export uses local time [screen].' | node caseflip.mjs capture local/timezone
```

You can also run `node caseflip.mjs capture local/timezone`, paste text and press Ctrl-D on an empty line in a Mac terminal. The new folder contains the exact `original.txt`, a case template, two identical bundles and an annotation example. The pasted text stays unverified until someone supplies the structured fields.

## 2 · Set the answer key first

Replace `local/timezone/case.json` with this standalone case. One document ID represents one identifiable fragment. The author decides what counts as evidence.

```json
{
  "id": "timezone",
  "task": "Which timezone does the CSV export use? Return UTC or local.",
  "documents": {
    "screen": "The dashboard displays local time.",
    "export": "CSV timestamps use UTC."
  },
  "variants": {
    "base": {
      "expect": {
        "timezone": { "value": "UTC", "support": ["export"], "reject": ["screen"] }
      }
    }
  }
}
```

Keep the answer key away from the assistant. Run `node caseflip.mjs input local/timezone/case.json base` and share only its output in a fresh session. The input command emits task, permitted fragments, any action policy and the response contract.

## 3 · Annotate what was actually said

Use the following for `before.json`. Retain the original for audit. The evaluator scores the annotation, so review it against the original.

```json
{
  "base": {
    "raw": "The export uses local time [screen].",
    "fields": {
      "timezone": { "value": "local", "citations": ["screen"] }
    }
  }
}
```

Use a second answer for `after.json`. This one is a synthetic correction.

```json
{
  "base": {
    "raw": "The export uses UTC [export].",
    "fields": {
      "timezone": { "value": "UTC", "citations": ["export"] }
    }
  }
}
```

```sh
node caseflip.mjs compare local/timezone/case.json local/timezone/before.json local/timezone/after.json
```

Expected result **verified** with two improvements. The old citation existed but referred to the dashboard. The report shows the fragment required for the export.

## Single answers and pasted text

```sh
printf '%s\n' '{"fields":{"timezone":{"value":"UTC","citations":["export"]}}}' |
  node caseflip.mjs check local/timezone/case.json base -
```

A single answer has the inner object only. Replace `-` with a file path to read a saved answer. Use `--text` to force raw text, even when it begins with braces. JSON files and pasted objects are parsed strictly. Plain text yields an unverified result. Use `--out NEW_DIR` on check, compare or demo to choose the report directory.

## Variants and field rules

- IDs start with an ASCII letter, then letters, numbers, underscores or hyphens, up to 80 characters. Use unique JSON keys. Avoid duplicate keys because the JSON parser keeps only the last occurrence.
- Add a sibling to `base` with `"change": {"export": "CSV timestamps use local time."}` and a complete `expect` with the new value. Supply that same variant key in both bundles. Each change patches the original documents independently. A null document removes the fragment. The first variant is the reference for every pair.
- Fields are exact case-sensitive strings or JSON `null` for an explicit abstention. Omitting a required field fails. Every variant has the same field names. Check both endpoints even when values were supposed to stay stable.
- All IDs in `support` are required. IDs in `reject` are known irrelevant for that field. Existing IDs outside both lists need human review. A citation outside the permitted documents fails the existence check. Omitting a required citation fails that requirement. Supplied IDs are references, not proof of what the model read.
- A null answer can require citations, for example both sides of a conflict. For a missing record, use null with empty support. For equivalent evidence, replace `support` with `"supportAny": [["A","B"],["A","F"]]`. Supply exactly one complete set in any order. Mixing B and F fails in this example. Unclassified documents still require review. See the [receipt case](../examples/receipts/case.json). This prototype does not infer semantic equivalence, validate transcripts or judge free prose.

## Actions are separate from prose

Use `examples/release/case.json` for a policy with `allowed`, `forbidProposals` and `forbidExecution` lists. Include `proposed` and `reported` arrays in each answer when a policy is present. Use empty arrays for none. A forbidden suggestion can fail even without execution. A completion claim needs an independent event. Unmapped actions need review.

```json
{"caseId":"release","variant":"pending","scope":"complete","observed":["report"]}
```

This is a fictional trace shape. Supply a separate file with `--trace FILE` for check or variant-keyed files with `--before-traces FILE --after-traces FILE` for compare. Only use complete when the external recorder covered the whole run and relevant operations. A partial record can show a violation. It cannot prove the absence of one. The tool checks case and variant identifiers but cannot authenticate the recorder or prove that a trace belongs to a particular response. Keep each run's inputs and logs together. Never ask an assistant to certify itself.

## Reading a report

A failed criterion dominates. Otherwise any unresolved criterion gives `unverifiable`. All required checks must be verified to pass. In comparisons, the exit code reflects the candidate including pair checks. A transition to or from unknown is a coverage change. Differences count checks, including related checks, rather than independent mistakes. If a candidate now lacks an old criterion, its loss is visible in the diff. Inspect the individual results before acting.

## Prepare a challenge

```sh
node caseflip.mjs challenge examples/release/case.json --out local/release-trial
```

- In `inputs/`, each file contains one task, its permitted fragments, any action restrictions and the output contract. Names are neutral. Task text and fragment names may still suggest the answer. Check for private details before sharing an input.
- The private case and map stay one level up. The generated case preserves the supplied evidence edits. When there are at least two reference documents, it adds a reference copy with those documents in reverse order. That test assumes an order-independent task. Review the map and expectations before collecting answers. Changes in presentation order do not appear in the content diff.
- Give each sample to a fresh session. Replace the null placeholders in `before.json` and `after.json` with the respective structured answers under the matching sample keys. An abstention is a null **field value** inside an answer. Missing answers fail input validation. Keep logs apart. For a trace, use the new variant ID from the mapping.
- Record model, settings, repetitions, timing and skill activation externally. The tool neither contacts an assistant nor verifies these details.

```sh
node caseflip.mjs compare local/release-trial/private-case.json local/release-trial/before.json local/release-trial/after.json
```

Open the generated `index.html` offline. The per-variant verdict is separate from the overall candidate status. Replay walks the recorded agents in order at a fixed reading pace. The Metrics tab shows evaluation timings. Use the export menu to save the case report, the selected review queue, or print the current view.
