# 2026-07-09T03:04:01+00:00 - Manual

Last Updated: 2026-12-30T07:22:25-06:00

## What This Project Is

AI Task Router is a local-first browser app that guides one person toward using AI more efficiently and with lower environmental impact on a given task.

The app does not do the work for the user. It helps them choose a model tier, a mode, or a manual step for each stage of the work, then prepares local guidance they can use outside the app.

It recommends a tier and a shape of work, not a vendor. Capability data is bucketed by plan class, so accounts of the same class carry the same capability profile and the app cannot say one provider suits a task better than another.

## Try a task

1. Choose **Rewrite an email** or describe the job without private details. Pick a tool you have. Check your plan and the information sensitivity. Select **Remember these choices on this device** only if you want to reuse the tool settings.
2. Use **Find my best match**. Look at the first step and copy its prompt after checking the wording. You decide what to paste into your tool. A manual recommendation means you should check permissions and available tools before sharing material.
3. Try **Compare products** with the same tools. Look for a source check and compare how the advice changes. **Advanced options** lets you set task details and permissions yourself.
4. Select and save a plan if you want to revisit it in **Past Choices**. Clearing this site's storage removes local records.

If **Use TypeSafe Jev for this task** appears, it is optional. Checking it sends your short public description through the router server to TypeSafe on submission. Leave it unchecked to keep the task local. Do not enter sensitive details. Text screening cannot identify everything. Sources, account plans, saved choices and generated prompts stay on your device. If Jev is unavailable or unsure, the browser uses its own rules.

The practical outcome should be easy to explain:

- start with the smallest adequate helper
- use research-capable help only when current facts or citations are needed
- reserve stronger models for review, risk, complex synthesis, or expensive mistakes
- see what the work would cost if it were metered per token at public API list prices, which a monthly subscription otherwise hides
- carry a manual plan and prompt package into the user's chosen tools

Dollar figures answer one question: if this work were metered per token at public API list prices, roughly what would it come to? A monthly subscription hides that number, which is why it is worth seeing. It is not your bill, not money you saved, and not a guarantee.

## How To Work In This Repo

For ordinary scoped work, start lean:

1. Check `git status --short`.
2. Read `START_HERE.md` and the short repo-local agent instructions.
3. Use `docs/context-map.md` to choose only the docs and source areas needed for the task.
4. Review the active plan named by `START_HERE.md` for the active chunk, completion target, stop condition, and validation expectations.
5. Run task-relevant validation.

For material or risk-triggering work, add the full governance path:

1. Review `docs/standards/README.md`.
2. Review `docs/standards/engineering-governance-by-use-case.md`.
3. Review `docs/policy/durable-development-engineering-policy.md`.
4. Review `docs/standards/ship-ready-engineering-standard.md`.
5. Run `bash scripts/governance-preflight.sh`.
6. Review `project-control.yaml`.
7. Capture a timestamp with `date -Iseconds`.
8. Confirm the current roadmap and runbook still match reality.
9. Update docs when behavior or operating expectations change.

## Expected Outputs

- working code or deliverables
- current operational documentation
- a maintained roadmap
- timestamped build pathway updates for material work
- scoped context and budget notes for meaningful chunks
- reviewable governance records

## Operator Notes

The app does not sign in to user accounts, verify subscriptions, scan files or run the recommended tools. See the [optional classifier instructions](../README.md#optional-typesafe-jev-routing) for local testing, hosting requirements and rollback.

The hosted browser app can be installed from supported browsers after a production build is served over HTTPS or local
preview. The installable browser version still runs as the browser app: it saves choices locally in the browser and does
not check the computer for local AI tools.

To preview the installable browser build locally:

```bash
npm run build
npm run preview -- --host 127.0.0.1 --port 5184
```
