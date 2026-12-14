# Exploratory repeatability check · Luna

Selected after seeing data. The primary evidence-check transitions in p17 and p16 also occurred for repeat. Re-test those cases with p91 (alternate receipt) and p71 (unresolved audit) for context. Re-use identical packets. Five independent session pairs, Luna default settings. Within a pair use the same order. Rotate task order between pairs and alternate which condition is started first. Sessions can run concurrently. No editing or retries. One four-answer JSON batch per fresh session. No inherited turns.

| Pair | Base | Skill | Launched first |
|---|---|---|---|
| 1 | a1 · q118 q101 q136 q152 | b1 · q128 q134 q103 q109 | base |
| 2 | a2 · q101 q136 q152 q118 | b2 · q134 q103 q109 q128 | skill |
| 3 | a3 · q136 q152 q118 q101 | b3 · q103 q109 q128 q134 | base |
| 4 | a4 · q152 q118 q101 q136 | b4 · q109 q128 q134 q103 | skill |
| 5 | a5 · q152 q136 q101 q118 | b5 · q109 q103 q134 q128 | base |

Count per-field transitions in supported correctness, separate engine calls and most importantly how often the initial transition repeats in the same direction. Report the counts for all five pairs, with a descriptive consistency threshold of at least four of five pairs in the same direction. Related fields, model caching, order effects and post-selection preclude inferential conclusions. Do not mix into the primary data.
