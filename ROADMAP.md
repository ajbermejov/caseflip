# Roadmap

These priorities build on the [synthetic benchmark](docs/experiments.md), the [local lab](experiments/field/README.md) and the [activation pilot](experiments/activation/README.md).

## Can a new contributor explain a failure?

Ask five developers unfamiliar with Caseflip to turn a saved mistake into a case. The target is for at least four to add a case and explain the failing check within ten minutes without help. Record where they hesitate, including how they interpret `unverifiable`. Use the observed problems to prioritize changes to the [case guide](docs/cases.md) and reports.

## Can independent reviewers reproduce the labels?

Have two reviewers label new scenarios independently. Record disagreements about required citations, explicit abstentions and the scope of action traces. Publish the decision rules and unresolved counts. Freeze a new benchmark version with whole scenarios held out. Preserve the [original pilot](benchmark/PLAN.md) for replication.

## Does a change help across repeated runs?

Predeclare a primary outcome and repeat count. Collect paired answers in fresh sessions, alternate condition order and hold the model, settings and tools fixed. Record whether a skill actually ran or its instructions were pasted. Report paired changes, coverage and denominators alongside generation time and cost when available. Keep replay measurements separate.

To propose a case for these studies, start with [CONTRIBUTING.md](CONTRIBUTING.md). Use material you can share publicly.
