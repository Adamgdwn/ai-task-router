# Prompt Register

Last Updated: 2026-12-30T18:05:38-06:00
Status: active
Owner: Technical Lead
Status Updated: 2026-12-30T18:05:38-06:00

Recommended prompts are generated locally and sent only by the user. The optional classification request has a fixed set of questions. Task text is passed as data. Only a validated category and evidence flags can influence routing.

| Prompt surface | Source | Composed from | Reaches a model when |
| --- | --- | --- | --- |
| Task classification | `server/jev.ts` | Fixed work categories and questions about recency and citations, plus a short public description | One opt-in submission through the same-origin server |
| Your AI Guide v1 | `server/guideDecisions.ts` | Fixed choices, fit and optional evidence checks. Public practice description only. | Mock responses here. Future authorized OldSkoolAI check only after separate consent and spending gates. |
| First prompt | `src/ui/screens/FirstStep.tsx` | Task, stage, allowed sources and review requirement | The user copies the prompt and pastes it themselves |
| Prompt package steps | `src/domain/prompting/promptPackageGenerator.ts` | The accepted route's steps, the user's own task description, and the sources the user marked as includable | The user copies a step and pastes it themselves |
| Route step instructions | `src/domain/routing/` | Task intake, tool inventory, and the selected route strategy | Same - only by hand |
| Stage guidance actions | `src/domain/routing/stageGuidance.ts` | The project stages the task decomposes into | Same - only by hand |

Step kinds are fixed by `routeStepKinds` in `src/domain/schemas.ts`: `model`, `research`,
`artifact`, `human review`, `manual`. Only `model` steps produce text intended for a tool; the rest
are instructions to the person.

## Review Obligation

Wording changes to these surfaces are product copy changes, not refactors. Anything that alters what
a user is told to paste - or that adds user content to a prompt the user did not choose to include -
needs the same review as user-facing copy, and re-checks the source-permission rules in
`docs/tool-permission-matrix.md`.
