# Protect the OldSkoolAI Router release

Last Updated: 2026-12-30T19:31:07-06:00
Status: active
Owner: Router maintainer

## Current status after coordination

Another session pushed website commit `8d606a5` during this review. Website main was clean and even with GitHub on the final repository check. The Finance branch incorporated it at `003c2ef`, which became website main while this review was in progress. **All 23 original files on both remote branches matched the recovery snapshot byte for byte.** The Git revision gate first failed on the prior website base, then passed for both new revisions. No website files were edited by the Router session. The immediate missing-files risk has been addressed in those branches.

At capture, remaining work belonged to the Router repository (base `aab5e24`, no ahead or behind commits). The captured scope included 58 modified and 43 new scoped files, nothing staged, plus one unrelated portfolio status file excluded here. The original 82 paths appear below. The following 19 new paths are separate from that release and should be reviewed as tooling, Guide code, tests and handover. Existing release docs were updated in place.

- `docs/2026-12-30 - Guide Evaluation.md`
- `docs/2026-12-30 - Router Coordination.md`
- `docs/2026-12-30 - Router Release Protection.md`
- `docs/2026-12-30 - Your AI Guide Contract.md`
- `release/oldskoolai-2026-12-30.json`
- `scripts/build-guide-kit.mjs`
- `scripts/check-guide-preview.mjs`
- `scripts/website-release.mjs`
- `scripts/website-release.node-test.mjs`
- `server/guideDecisions.ts`
- `src/guide/RouterGuide.tsx`
- `src/guide/YourAiGuide.tsx`
- `src/guide/client.ts`
- `src/guide/coaching.ts`
- `src/guide/contract.ts`
- `src/guide/guide.css`
- `src/tests/guide/fixture.tsx`
- `src/tests/guide/index.html`
- `src/tests/unit/guideDecisions.test.ts`

Adam approved the scoped Router commit and push on December 30. Free Router source is isolated in `231cdb0`. Keep the separate tooling and Guide commit reviewable. Require the candidate website revision check in CI before the next release. No repository migration, visibility change or branch setting change is part of this synchronization.

## Verification after both site releases

Vercel served `8d606a5` and then `003c2ef` on the main domain. Both passed all 17 public file comparisons, launch links, the previous address and a fresh offline routing check. The baseline receipt records the earlier capture as provenance. Its verified file digests are unchanged.

## Opening observation before the website commit

The [hub](https://oldskoolai.com/ai-task-router) has two launch links. The [campaign](https://oldskoolai.com/go/router) has one. All three opened the [standalone entry](https://oldskoolai.com/tools/ai-task-router/index.html). Vercel confirmed the uploaded build was serving production. Verified all 17 public responses against SHA-256 digests, the HTML no-transform header and the legacy [Pages address](https://ai-task-router.pages.dev/) (HTTP 200). Today's release was uploaded from a dirty website checkout. The Git base shown by Vercel cannot reproduce it by itself.

After fetch, both main branches were 0 ahead and 0 behind their upstreams. Both indexes were empty. The separate Finance Path worktree started from the same website base and originally lacked the router. Its lesson and finance edits are outside this scope. **Do not promote or merge a website build missing the release.** This is a requested coordination hold, not an installed branch rule. Existing automatic deployment is unchanged.

## Initial recovery sequence and future safeguards

Steps 1–3 for the original website commit and Finance merge have been completed by the other sessions. Enforcing the independent CI check remains outstanding. Do not repeat a completed website push.

1. Workspace Codex should coordinate a brief website release window with Claude. Recheck the serving deployment, both Git indexes and all worktrees immediately beforehand. If anything changed, review just the affected hunks. Never reset, stash or stage an entire working tree.
2. Obtain Adam's scoped commit, push and production approval. A push/merge that can cause a Vercel deployment requires the same release approval. **Protect the website first.** Have Claude include only the 17 static files and the six website integration paths below, reviewing shared files by hunk. Verify the candidate in a clean checkout using the baseline command below. Run the website's typecheck, lint, tests and build. Confirm links, shell, offline scope and no-transform header on staging. Coordinate promotion and public checks. The website worktree is not itself proof of what the candidate commit contains.
3. Bring that website commit into the Finance branch before its next deployment. Give the website an independent required CI check for bundle integrity and the launch routes. Until Claude installs it, run verification on every deployable revision. A site-only test can disappear with its own branch, so keep the required check or its expected digest outside that revision. Do not touch unrelated changes.
4. On approval, commit the Router baseline separately from new release tooling, docs and Guide work. The inventory is historical. For files changed again, compare the snapshot versions and separate hunks. Rebuild in a clean checkout and compare to the receipt. The worker includes the Git SHA in a comment, so a new commit can legitimately change its hash. Never hand-edit generated files to match. Publish a fresh receipt for the next approved revision.
5. Roll back a faulty site to the verified deployment above only after checking for newer unrelated releases. Otherwise restore the router subtree and narrowly scoped links/header from a reviewed known-good revision and restage. Preserve the previous Pages origin and link. Saved plans there are tied to the original browser. No DNS change or automatic migration.

## Recovery and evidence

The Router working tree and website remain intact. Local supplemental recovery snapshots are in `tmp/router-live-20261230/` in the Router project. They contain only changed files relative to the recorded bases. `inventory.json` lists their hashes. `live.json` contains the byte comparisons. Verify ZIP checksums and inspect recovered files in isolation before applying individual hunks. Never unzip into a shared checkout. This is a local recovery aid, not cloud backup or permanent protection.

Run `node scripts/website-release.mjs verify "/path/to/website"` from this repository to check a website tree against `release/oldskoolai-2026-12-30.json`. It checks the exact static file set, digests, scope, references, graphic and free build. Separately run the website tests and verify both launch pages and legacy link in the browser. The release procedure for later revisions is in [the deployment guide](deployment-guide.md).

## Exact pre-development inventory

These are the files as found before the new Guide and release work. The unrelated Router portfolio status document was excluded. No additional committed changes on either main awaited a push.

### Website

Base `d6e20d93950898e04f872fe3518450ecd535513f`. Local `website.zip` SHA-256 `327a5edbb07b0e2f81f63968727dc0cfd2551c57134025db2407df56c4fbfa56`.

Modified (4)

- `eslint.config.mjs`
- `next.config.ts`
- `src/app/ai-task-router/page.tsx`
- `src/lib/campaign-landings.ts`

Untracked (19)

- `public/tools/ai-task-router/assets/index-B5Bqgz9G.css`
- `public/tools/ai-task-router/assets/index-CgY0Xjpf.js`
- `public/tools/ai-task-router/brand/guided-ai-labs-logo-dark-safe.svg`
- `public/tools/ai-task-router/brand/guided-ai-labs-mark.svg`
- `public/tools/ai-task-router/brand/owl.png`
- `public/tools/ai-task-router/brand/router.webp`
- `public/tools/ai-task-router/index.html`
- `public/tools/ai-task-router/manifest.webmanifest`
- `public/tools/ai-task-router/pwa/icon-192.png`
- `public/tools/ai-task-router/pwa/icon-512.png`
- `public/tools/ai-task-router/service-worker.js`
- `public/tools/ai-task-router/tools/LICENSE.txt`
- `public/tools/ai-task-router/tools/claude-color.svg`
- `public/tools/ai-task-router/tools/copilot-color.svg`
- `public/tools/ai-task-router/tools/gemini-color.svg`
- `public/tools/ai-task-router/tools/openai.svg`
- `public/tools/ai-task-router/tools/perplexity-color.svg`
- `src/lib/ai-task-router.test.ts`
- `src/lib/ai-task-router.ts`


### Router

Base `aab5e244d7dcab79ac567a71870a468358074a71`. Local `router.zip` SHA-256 `d9c5788abad07d3423091b81bc84c6947f6186eca495ead3e2d338a0eea7f735`.

Modified (58)

- `.gitignore`
- `CARRY_FORWARD.md`
- `README.md`
- `START_HERE.md`
- `docs/2026-07-05-impact-estimator-methodology.md`
- `docs/2026-07-09-cloudflare-deploy-turnover.md`
- `docs/2026-07-09-current-build-pathway.md`
- `docs/CHANGELOG.md`
- `docs/agent-inventory.md`
- `docs/architecture.md`
- `docs/deployment-guide.md`
- `docs/manual.md`
- `docs/model-registry.md`
- `docs/prompt-register.md`
- `docs/risks/risk-register.md`
- `docs/tool-permission-matrix.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `project-control.yaml`
- `public/manifest.webmanifest`
- `public/service-worker.js`
- `scripts/check-bundle-budget.mjs`
- `scripts/web-release-candidate-scan.mjs`
- `scripts/web-release-candidate-scan.node-test.mjs`
- `src/App.tsx`
- `src/domain/catalog/catalogFreshness.ts`
- `src/domain/defaults/everydayToolCatalog.ts`
- `src/domain/export/exportImport.ts`
- `src/domain/impact/impactEstimator.ts`
- `src/domain/prompting/promptPackageGenerator.ts`
- `src/domain/routing/candidateGeneration.ts`
- `src/domain/routing/hardGates.ts`
- `src/domain/routing/providerModeProfiles.ts`
- `src/domain/routing/routeEconomics.ts`
- `src/domain/routing/stageGuidance.ts`
- `src/domain/routing/taskDecomposition.ts`
- `src/domain/routing/toolModeCatalog.ts`
- `src/main.tsx`
- `src/pwa/registerServiceWorker.ts`
- `src/styles.css`
- `src/tests/e2e/mvp-workflows.spec.ts`
- `src/tests/unit/App.test.tsx`
- `src/tests/unit/catalogFreshness.test.tsx`
- `src/tests/unit/exportImport.test.ts`
- `src/tests/unit/hardGates.test.ts`
- `src/tests/unit/impactEstimator.test.ts`
- `src/tests/unit/routeCandidates.test.ts`
- `src/tests/unit/routeCardGenerator.test.ts`
- `src/ui/screens/HelpScreen.tsx`
- `src/ui/screens/RouteArtifactScreens.tsx`
- `src/ui/screens/RouteLogScreen.tsx`
- `src/ui/screens/SetupScreens.tsx`
- `src/ui/screens/TaskRoutingScreens.tsx`
- `src/ui/screens/screenDefinitions.ts`
- `src/ui/state/useTaskRouting.ts`
- `tsconfig.json`
- `vite.config.ts`

Untracked (24)

- `functions/api/classify.ts`
- `public/_routes.json`
- `public/brand/owl.png`
- `public/brand/router.webp`
- `public/tools/LICENSE.txt`
- `public/tools/claude-color.svg`
- `public/tools/copilot-color.svg`
- `public/tools/gemini-color.svg`
- `public/tools/openai.svg`
- `public/tools/perplexity-color.svg`
- `scripts/check-everyday-routes.mjs`
- `scripts/check-router-preview.mjs`
- `scripts/preview-jev.mjs`
- `server/dev.ts`
- `server/handler.ts`
- `server/jev.ts`
- `src/domain/routing/taskIntent.ts`
- `src/router.css`
- `src/tests/unit/everydayRouting.test.ts`
- `src/tests/unit/jev.test.ts`
- `src/ui/Icon.tsx`
- `src/ui/screens/FirstStep.tsx`
- `src/ui/screens/StartHereScreen.tsx`
- `src/ui/state/quickRoute.ts`
