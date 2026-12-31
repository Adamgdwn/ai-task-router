# 2026-07-09T03:04:01+00:00 - AI Task Router

Last Updated: 2026-12-31T13:58:53-06:00

Describe a task, select the tools and plans you have, and set the privacy level. The OldSkoolAI router recommends a starting tool and mode, explains the first step, and gives you a prompt to copy. You can compare routes or save a plan in this browser. No sign-in is required.

The default app works locally, including offline after installation. An optional Jev classifier can help interpret a short, public task when the person explicitly asks for that check.

## What It Recommends, And What It Does Not

It recommends a **tier** — small, mid, frontier, research, or artifact — and a **shape of work**: which weight of help belongs at which stage, and where a person should review.

It does not know which vendor suits your task. Capability data is bucketed by plan class, not by vendor, so a paid ChatGPT plan and a paid Claude plan carry the same capability profile in the scoring. Where a route names a specific app, that is because you told the app which tools you have, not because it judged one provider better than another for this task.

## What It Helps You Do

- see which weight of help belongs at each stage of the work, instead of using one tool for everything
- separate framing, fact-checking, drafting, reviewing, and packaging
- see when a lighter route is enough and when a stronger model or research-capable tool earns its cost
- see what the work would cost if it were metered per token at public API list prices, which a monthly subscription otherwise hides
- save a local Decision Card and copy-ready prompt package without sending the task anywhere

Dollar figures answer one question: if this work were metered per token at public API list prices, roughly what would it come to? A monthly subscription hides that number, which is why it is worth seeing. It is not your bill, not money you saved, and not a guarantee.

## Product Boundary

This project is not an autonomous agent.

The MVP may:

- recommend AI tool/model/toolchain routes
- generate route cards
- generate step-by-step prompt packages
- save local route decisions
- capture local route feedback
- export Markdown, JSON, and CSV artifacts

The MVP must not:

- run a task or send a generated prompt to a provider
- contact external systems beyond the optional classification check below
- execute actions
- send, publish, merge, schedule, delete, deploy, or modify external records
- store credentials in the browser or repository
- perform live source search or file indexing
- include hidden telemetry

## Current Status

Status: The browser-only version is live on OldSkoolAI. Jev remains disabled on the website. The desktop track was retired in July 2026.
Status Updated: 2026-12-30T17:35:18-06:00

Public repository: https://github.com/Adamgdwn/ai-task-router

Current online app: https://oldskoolai.com/tools/ai-task-router/index.html

[Open the previous version](https://ai-task-router.pages.dev/) in the original browser to recover older plans. Browser storage is separate for each site.

Current public hub: https://oldskoolai.com/ai-task-router/

Current target: v0.2 Local Web App MVP

Active plan: [docs/2026-07-09-current-build-pathway.md](docs/2026-07-09-current-build-pathway.md)

Product brief: [docs/PRODUCT_BRIEF.md](docs/PRODUCT_BRIEF.md)

Impact-estimator methodology: [docs/2026-07-05-impact-estimator-methodology.md](docs/2026-07-05-impact-estimator-methodology.md)

Public impact insight update: [docs/2026-07-05-public-impact-insight-cloudflare-update.md](docs/2026-07-05-public-impact-insight-cloudflare-update.md)

## Planned Stack

- Vite
- React
- TypeScript
- Zod
- Dexie / IndexedDB
- Vitest
- Playwright
- Web app manifest and service worker for the hosted/PWA install path

## Local Setup

Use Node 24 and npm. The quota test uses Node’s built-in SQLite module. Install dependencies with the lockfile.

```bash
npm ci
```

Run the local app:

```bash
npm run dev
```

Run the smoke test:

```bash
npm run test
```

Run the web release-candidate artifact scan after a production build:

```bash
npm run build
npm run scan:web-rc
```

### Browser regression checks

After `npm run build`, run `node scripts/check-everyday-routes.mjs` for 240 mobile-size cases. Run `node scripts/check-router-preview.mjs` to simulate losing connectivity after the first visit. Both commands use a local preview and a fresh browser. No provider API or production account is needed.

For the website use `node scripts/website-release.mjs candidate` for local review and `node scripts/website-release.mjs release` for an approved clean source revision. The default root build is for local testing.

### Try a workday offline

Run `node scripts/build-workday-preview.mjs` after installing dependencies and open `build/workday/index.html` in a browser. Plan your day, compare two options or draft a follow-up. Change one detail, copy only what you intend to share and check the resulting answer yourself. This separate local preview uses the Guide’s prompt editor and fixed coaching tips. It cannot access your accounts or use Jev. Drafts live in the open tab. Reloading restores the examples. Anything you choose to copy goes to your operating system clipboard.

Run `node scripts/check-workday-preview.mjs` with Playwright Chromium installed. This checks the single file offline, including narrow screens, denied clipboard access and draft reset. Keep this preview outside website releases.

### OldSkoolAI release and Your AI Guide

The [latest handoff](docs/2026-12-31%20-%20Router%20Coordination.md) lists the Guide 1.2.0 and static pins. See [design research and tests](docs/2026-12-31%20-%20Router%20Research%20and%20Validation.md) for the free classifier comparison and the two fictional trials. Prompt practice stays local by default.

Use the [single-source build and revision check](docs/deployment-guide.md) and [initial rescue inventory](docs/2026-12-30%20-%20Router%20Release%20Protection.md). The [Guide contract](docs/2026-12-30%20-%20Your%20AI%20Guide%20Contract.md) describes the separate learner component, four decision types, website-only progression and return links. See the [cost model and limitations](docs/2026-12-30%20-%20Guide%20Evaluation.md). The older Jev demo below is separate and does not enforce course eligibility.

### Historical Pages demo and optional local Jev checks

Run `npm run dev:jev` with `TYPESAFE_API_KEY` supplied through the approved environment loader. The preview listens on loopback, forwards only the necessary environment to Vite and allows 100 checks per process. Without a key it demonstrates the local fallback. Use `npm run dev` for the fully local experience.

Jev classifies the requested work, recency and citation requirements in one [System One request](https://docs.typesafe.ai/models). The browser still chooses the tool, checks permissions and builds prompts. No provider gets the tool inventory, selected sources or saved plans. The only task field sent is the description. The checkbox applies to a single public submission of at most 600 characters with no sources selected. Simple sensitive-text checks can miss private information. Use synthetic or public descriptions only. Advanced routing stays local.

These historical Pages steps do not apply to OldSkoolAI. Keep the previous origin unchanged for saved plans. Before enabling this on any other hosted site, obtain separate release approval and review vendor privacy, abuse limits and the project risk classification. Keep the browser build and the server switch off for an ordinary static release.

1. In an approved Cloudflare Pages environment, bind D1 as `ROUTER_QUOTA` and initialise the daily counter with the SQL below. The app stores just a UTC day and a count. No task text or user identifiers go to D1.
2. Keep `TYPESAFE_API_KEY` as a server secret. Set `JEV_ENABLED=true` only in the server environment. Do not use a Vite prefix for private settings.
3. Build the UI with `VITE_JEV_ENABLED=true npm run build` and include `functions/api/classify.ts` in the Pages release. [Pages routing](https://developers.cloudflare.com/pages/functions/routing/) is restricted by `public/_routes.json`. A static-only server cannot run the classifier.
4. Test an unchecked request, a public opt-in, a blocked private example and quota failure. Verify that task text is excluded from operational logs. Quota reserves up to 1,000 attempts per UTC day across all visitors before calling Jev. This limits upstream calls only. Review edge rate limits before public enablement.
5. To turn it off, disable `JEV_ENABLED` and rebuild without the UI flag. Existing browsers fall back locally if the check fails. No local data migration is needed.

```sql
CREATE TABLE IF NOT EXISTS router_checks (day TEXT PRIMARY KEY, used INTEGER NOT NULL);
```

After the production build, run `node scripts/check-router-preview.mjs` for local mode, or append `--jev` for the optional build. Both exercise offline routing. The optional test intercepts the request locally and simulates an unavailable provider.

Build the app:

```bash
npm run build
```

Preview the production web/PWA build locally:

```bash
npm run preview -- --host 127.0.0.1 --port 5184
```

The hosted browser app now includes an install manifest, Guided AI Labs app icons, and a production-only service worker.
Supported browsers may offer an Install app option when the site is served over HTTPS or local preview. The app never
checks the user's computer; local AI tools are added by hand in My AI Tools.

Run Playwright against the hosted production app:

```powershell
$env:PLAYWRIGHT_BASE_URL="https://oldskoolai.com/tools/ai-task-router/index.html"
npx playwright test
```

```bash
npm run dev -- --host 127.0.0.1 --port 5173
```

## Project Classification

Primary use case: AI decision-support web application

Selected risk tier: low

Selected governance level: 1

Sensitive data: No external sensitive-data processing in MVP. User-entered task metadata and local route logs only.

Production action capability: None. No execution mode exists.

Human approval required: Required for public-facing risk, regulated/highly restricted scenarios, and any future high-impact route recommendation.

## Documentation

- [Product brief](docs/PRODUCT_BRIEF.md)
- [Architecture](docs/architecture.md)
- [Context map](docs/context-map.md)
- [Current build pathway](docs/2026-07-09-current-build-pathway.md)
- [Manual](docs/manual.md)
- [Roadmap](docs/roadmap.md)
- [Public launch master plan](docs/2026-07-04-public-launch-master-plan.md)
- [Old Skool AI hub handoff package](docs/2026-07-04-old-skool-ai-hub-handoff.md)
- [Cloudflare production launch smoke](docs/2026-07-05-cloudflare-production-launch-smoke.md)
- [Public hub and cross-site link smoke](docs/2026-07-05-public-hub-and-cross-site-link-smoke.md)
- [Public impact insight Cloudflare update](docs/2026-07-05-public-impact-insight-cloudflare-update.md)
- [Public stage guidance Cloudflare update](docs/2026-07-05-public-stage-guidance-cloudflare-update.md)
- [Public PDF report Cloudflare update](docs/2026-07-05-public-pdf-report-cloudflare-update.md)
- [Release and security readiness packet](docs/2026-07-04-release-security-readiness-packet.md)
- [Web release candidate security pass](docs/2026-07-04-web-release-candidate-security-pass.md)
- [ADR-0002: abandon the desktop track](docs/decisions/adr-0002-abandon-desktop-track.md)
- [Security policy](SECURITY.md)
- [Durable development policy](docs/policy/durable-development-engineering-policy.md)
- [Engineering standards](docs/standards/README.md)
- [Document control standard](docs/standards/document-control-standard.md)
- [Ship-ready standard](docs/standards/ship-ready-engineering-standard.md)


## UI assets

The owl comes from [OldSkoolAI](https://oldskoolai.com/). Provider icons come from `@lobehub/icons-static-svg` and retain their [licence](public/tools/LICENSE.txt). The [computer illustration](public/brand/router.webp) was created with built-in ImageGen on a transparent background and encoded as WebP.

<details>
<summary>Illustration prompt</summary>

Create one standalone original illustration on transparent background for the right side of the OldSkoolAI task router interface. Landscape wide 2:1 composition. Beautiful hand-inked vintage computer manual editorial illustration, tasteful 1980s print style with dark forest-green pen outlines, fine hatching and restrained stipple texture, flat muted mint and warm sand fills and quite small pops of vivid burnt orange. Centered subject is a charming, chunky vintage all-in-one beige personal computer in three-quarter view with the face directed slightly toward the left. On its deep teal green CRT screen is a simple mint green smiling pixel face, two tall eyes and a low stepped smile. Keyboard in perspective in front, wired mouse, a small terracotta coffee cup giving off two wisps of steam to the left, a couple of thin closed green books to the right. From the left edge a single hand-drawn curly dashed swoosh curves playfully up toward a small flying folded orange paper airplane, evoking routing. A few tiny four-point gold and teal sparkles about the scene. Tight horizontal grouping with negative space beyond the objects, grounded by small hatched cast shadows only. Warm, nostalgic, sophisticated, precise line art suited to a professional training app. No lettering, no numerals, no logos, no person, no border, no backdrop, no desk surface, no gradient, no photorealism. Show the entire grouping, no cropping, minimal outer margins.

</details>
