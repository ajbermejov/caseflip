# Design and prior work

The prototype focuses on comparing already collected answers when a small change in the input should, or should not, alter a decision. A human identifies which sources support each field. The unit of reuse is a case with small answer bundles.

## What we considered before implementation

| Public project | License reported by upstream | Scope relevant to this decision | Inspected |
|---|---|---|---|
| [SkillCheck](https://github.com/sx4im/skillcheck) | MIT | Paired with/without evaluations and blind grading | README |
| [Alibaba skill-up](https://github.com/alibaba/skill-up) | Apache-2.0 | Agent execution, workspace fixtures, rules, scripts and model judges | README |
| [Promptfoo](https://github.com/promptfoo/promptfoo) | MIT | Echo replay and user-defined assertions | Documentation and local execution |
| [grounding-probe](https://github.com/vinimabreu/grounding-probe) | MIT | Change or remove evidence and regenerate to measure dependence | README |
| [evigate](https://github.com/shiki-yusuke/evigate) | MIT | Check coding-agent claims against observations from session logs | README |

These approaches overlap. No novelty or comparative performance claim is implied. License labels describe the inspected projects, not every dependency. No upstream implementation or dataset is bundled.

## Reuse decision

First we tried [Promptfoo Echo](https://www.promptfoo.dev/docs/providers/echo/) with a synthetic claim and two containment assertions. The same saved answer passed a check for the test-report reference and failed the approval-reference check. This solves replay. We still needed the mapping from field to source, separate unknown states, paired changes and an independent action record.

The small rule module in [src/engine.mjs](../src/engine.mjs) is shared by the standalone CLI and an optional [Promptfoo assertion](../integrations/promptfoo). Teams already using Promptfoo can keep its evaluation runner. The local CLI handles saved answers and generates the three-state report without installing that runner. It does not collect agent logs, launch assistants or manage provider credentials.

## Deliberate limits

The reviewer annotates support ahead of time. That work may dominate setup cost. Exact strings make the comparison deterministic but penalize legitimate alternative spellings. Unannotated citations may need review. The case author is responsible for matching traces and checking that annotations are faithful. Raw answers can contain additional claims nobody annotated. Run a small user study before adding more formats or providers.
