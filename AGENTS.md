# 2026-07-09T03:04:01+00:00 - Agent Instructions

Last Updated: 2027-01-01T10:32:20-06:00

## Normal Startup

For ordinary scoped work:

1. run `git status --short`
2. read this file
3. use `docs/context-map.md` when context routing is unclear
4. inspect the specific files, errors, or docs needed for the task
5. run targeted validation after the change

Do not turn `START_HERE.md`, pathway docs, governance standards, Graphify, plugins, MCP servers, or provider tools into an automatic startup chain for every small edit.

## Governance Triggers

Before making material or risk-triggering code or configuration changes in this repository:

1. read `START_HERE.md`
2. review the active plan named in `START_HERE.md` (default `docs/2026-07-09-current-build-pathway.md`)
3. review `docs/standards/README.md`
4. review `docs/standards/engineering-governance-by-use-case.md`
5. review `docs/policy/durable-development-engineering-policy.md`
6. review `docs/standards/ship-ready-engineering-standard.md`
7. review `docs/standards/document-control-standard.md` when creating or materially updating controlled docs, pathway notes, ADRs, runbooks, registers, validation logs, or handoffs
8. run the governance preflight check
9. review `project-control.yaml`
10. note any open exceptions relevant to the work
11. capture a timestamp with `date -Iseconds`
12. proceed only after the project passes preflight or any gaps are explicitly accepted

Risk-triggering work includes production, deployment, authentication, authorization, payments, secrets, sensitive data, database migrations, customer communications, external side effects, infrastructure or provider settings, destructive actions, autonomous tool use, risk classification, governance policy changes, or release readiness.

## Preflight

```bash
bash scripts/governance-preflight.sh
```

## Working Rules

- Follow the repository standards by default.
- Use `docs/standards/README.md` as the standards map for coding and release work.
- Confirm the requested work matches the project's `use_case.primary` classification.
- Apply the durable development standard: build the smallest useful thing in the safest durable way.
- Treat Definition of Shipped as a separate evidence gate before declaring meaningful work complete.
- Apply the document-control standard to durable docs, pathway notes, ADRs, registers, validation logs, and handoffs.
- Use `docs/standards/context-hygiene-standard.md` for long sessions, scoped repository reads, compaction, and handoffs.
- Apply lean startup: keep always-on checks short, and trigger heavy governance, Graphify, plugin, MCP, and release checks by task risk or scope.
- Use `docs/context-map.md` to route task-specific context before loading broad docs or source trees.
- Do not silently skip required documentation or controls.
- Record justified deviations as exceptions.
- Reassess governance when risk, autonomy, data sensitivity, or money movement changes.
- Keep work in context-window-friendly chunks with one objective, clear files, validation, and handoff notes.
- Define the target completion state for each meaningful chunk: `Draft complete`, `Task complete`, `Integration complete`, `Release ready`, or `Blocked`.
- Project completion is a human decision. Agents may report only bounded completion states when the documented criteria and verification evidence support that label.
- Stop when the chunk's definition of done is met, when its stop condition is reached, or when repeated attempts stop producing new evidence.
- In the active plan document, label active and planned chunks clearly and keep the document's existing heading pattern.
- Timestamp material work, decisions, validation, and handoffs.
- Update the active plan named by `START_HERE.md` when the active plan, status, or next chunk changes.

## Router and Guide releases

This public repository records the source on GitHub `main`. The website's `main` records what is live. Builds flow from here to the website. Never bring website code, lessons or answers into this repository.

A published tag means the build is ready for installation. Use annotated tags such as `guide-v1.3.0` and `router-2026-12-31`. For a second Router build that day, use `router-2026-12-31.2`. Never move or reuse a tag. Give a fix a new version or date suffix.

1. Commit and test the change, then push the approved source to `main`. Push only approved refs by name.
2. In a clean checkout of that exact commit, run `node scripts/build-guide-kit.mjs --release` or `node scripts/website-release.mjs release`. Both require a live check against GitHub's main history. If verification fails, resolve it before building. For review, omit `--release` for the Guide or use `candidate` for the Router.
3. Verify the build and receipt before tagging that commit. Push only the new tag. Hand over the artifact, receipt, tag and full commit. State which browser request fields, responses, data sent to TypeSafe and consent wording changed, including when they stayed the same.

The website team runs `npm run check:router` before installation, installs only a tagged build with its receipt and keeps one current Router receipt in `docs/evidence`. Changes to data sent to TypeSafe require a privacy page update in the same release. Test the integration and run the check again before release. A newer available tag is informational. `STOP` blocks release. Retry `NOT CHECKED` until GitHub verification succeeds. The check verifies files and source history. Compatibility still needs testing.

The website team records requests in its own docs for Adam to pass on. Include any new or renamed lesson that links to the Router. Website tests should fail until the Router recognises it. To roll back, reinstall the last working tagged build with its receipt. Never patch generated files.

## Fundamentals-First AI Coding

Build fundamentals-first software. AI speed does not make bad code cheap.

Before meaningful coding, reach shared understanding. Use consistent domain language. Prefer deep modules with simple interfaces over shallow pass-through layers.

Let feedback loops set the pace: types, tests, linting, runtime checks, and user-visible validation.

Design interfaces deliberately, then implement in small vertical slices.

Avoid flimsy pass-through layers, generic helpers, premature abstractions, swallowed errors, untyped blobs, duplicated business rules, hidden production assumptions, and fake validation claims.

When you see weak design, flag it and propose the smallest safe improvement instead of rewriting the project.

Every change should make the next correct change easier.

## Context Hygiene

Operate with strict context hygiene. Keep active context minimal, relevant, current, and recoverable.

Work in clear phases. Summarize at phase boundaries. Compact or reset before quality degrades. Re-state critical constraints after compaction.

Narrow file scope before reading. Prefer targeted diffs and specific files over whole-repo exploration.

Treat tokens as a budget, but do not skip required governance, security, architecture, or task-critical reading.

The repository remembers. Agents rent context. Keep work packets, scout summaries, validation, and handoffs durable enough that the next agent does not need the chat thread.

Keep read-only scout outputs summary-only.

After a compaction, context clear, or fresh restart, treat the latest handoff or active work packet as the resume point. Then check `git status --short`, read the short repo-local instructions, read the active plan named by `START_HERE.md` only when the task needs it, and avoid archived logs or broad scans unless the current objective requires them.

## Graphify Policy

Use the canonical Graphify governance file:

`local Graphify governance file, when available`

Before broad source exploration, architecture analysis, dependency tracing, unfamiliar large-surface work, or cross-repo planning, use Graphify first and reference the workspace graph at:

`local Graphify workspace graph, when available`

Use the workspace graph for cross-repo routing. When a new repo becomes active, set up repo-local Graphify with:

```bash
graphify-setup-project /path/to/repo
```

For full semantic repo graphs in heavy active repos, run `/graphify /path/to/repo` from Claude Code. Current Graphify skills can use Claude Code subagents when no Gemini key is set, so policy should constrain token burn through per-repo scope, caching, strict ignores, and cheap updates rather than hard-coding a provider or extraction backend.

Use Graphify to orient, then inspect only the files needed for the actual change. Do not require Graphify for known files, build or test errors, small scoped edits, or routine docs checks. After code changes, update the relevant graph with `graphify update . --no-cluster`, or update the workspace graph for cross-repo work. Do not trigger a full `/graphify` rebuild to answer a question, at session start, or after a context clear; query the existing graph instead. A full semantic pass is a deliberate, once-per-major-change act, roughly 1M subagent tokens. Routine refreshes use the cheap incremental `graphify update . --no-cluster`. Preserve existing secret-handling rules: do not index, print, summarize, or commit secrets or environment files.

## Chunk Close-Out Protocol

At the end of every chunk of work:

1. Check `CARRY_FORWARD.md` — if it has any open items, surface them to the
   user before proceeding. If there are open flags that must survive the context
   reset, read them aloud and wait for confirmation.
2. Stage the relevant files, commit with a clear message, and push. Do this
   automatically — do not ask unless a carry-forward flag or blocker requires
   a decision first.
3. Confirm the push succeeded, then suggest `/compact` to compress the context
   window. Do not suggest `/clear` — compact preserves the summary of what was
   done, which is cheaper to resume from than a cold start.
4. `/clear` is an explicit user override only: use it when prior context had
   persistent wrong assumptions, or the next chunk is in a completely unrelated
   domain.
5. Do not auto-compact. Do not skip the commit step without flagging why.

A chunk ends when:
- the current definition-of-done in the active plan named by `START_HERE.md` is met, or
- a stop condition is reached (blocker, repeated failure, scope boundary), or
- the user signals done.

