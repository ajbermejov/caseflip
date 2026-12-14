# Supplementary experiment · schema-constrained generation

Following the frozen trial only 1/48 Apple outputs passed the format gate and there were no comparable Apple pairs. Preserve that finding. On the exact same inputs, separately test whether adding an output schema in the Apple runner yields at least 9/12 scorable paired skill contrasts and whether any real improvements and regressions are detected. This is exploratory. All cases have already been exposed. There is no fresh holdout. Never pool these results into H1–H3.

Use a new on-device session on every call, greedy, 700 tokens, first response only. Repeat all four conditions, with the original order, labels and scoring. One change to generation is enabling the framework's guided output with schema.swift, selecting field names by the task, ID choices from the supplied documents, and actions draft, send, schedule or other. The schema contains no correct answers. Values can be any string or null. Constraints mechanically limit invalid citations and actions. Errors and malformed outputs stay unscorable. No automatic repairs. The guided runner emits GeneratedContent.jsonString. Native activation is still untested.

The flags for this runner are listed in README.md.
