# Predeclared pilot · synthetic only

Freeze the three example families (release, dossier, meeting) and the separate final families (license, tolerance, handoff) before scoring. The author knows all examples. The final set is held out of engine development, not a blind independent replication. Only run it after development tests pass. Do not tune against it. Check SHA-256 against manifest.json before scoring. Record any later rule changes and replace the final set for the next experiment.

## Citation experiment

Use the same twelve saved responses for both checks. Each family has one valid citation, one real but irrelevant citation, one missing source and one unassessed source. The answer value is fixed and correct to isolate evidence. Valid means the citation supports the value. Invalid means absent or annotated irrelevant. Unresolved means no support judgment is available.

Compare citation existence alone with existence plus annotated support. Hypothesis: the second check admits fewer known invalid citations without losing any accepted valid ones. Report approved invalid / known invalid, accepted valid / known valid, rejected valid / known valid, unverified / all, and unresolved accepted / unresolved. Report raw counts. An unknown is never a pass. These deliberately balanced examples estimate no real-world rate.

## Replay experiment

Use all ten development variants with paired synthetic responses labelled without and with. Score each required field's decision separately from citation and action checks. Count correct values / fields, correct abstentions / expected nulls, unnecessary abstentions / expected values, wrong decisions that passed / wrong decisions, and full-case outcomes. Compare the expected change or stability of each field against the first variant. Record local evaluation time separately from generation. Synthetic responses cannot measure a skill effect. No model timing is available.

For a real follow-up, pre-register new independent cases. See docs/experiments.md.
