# 2026-07-03T11:49:34-06:00 - Deployment Guide

Last Updated: 2026-12-30T18:09:07-06:00
Status: active
Status Updated: 2026-12-30T18:09:07-06:00
Owner: Technical Lead

## OldSkoolAI website release

[Open the router](https://oldskoolai.com/tools/ai-task-router/index.html) from the [hub](https://oldskoolai.com/ai-task-router) or the [campaign page](https://oldskoolai.com/go/router). The previous Pages address remains available for older plans on their original device and browser. Browser storage cannot move automatically between these sites.

### Single source and reproducible delivery

The Agent Picker Tool repository owns the application. The website owns the static destination and launch pages. The website should receive only the generated `public/tools/ai-task-router/` directory. Never develop a fork under the website or mix the separate paid preview into this bundle.

1. Use Node 24 and the locked dependencies in a clean, reviewed Router checkout. Run `npm ci`, `npm run test -- --maxWorkers=1`, `node --test --test-concurrency=1 scripts/*.node-test.mjs`, `npm run build`, `npm run scan:web-rc` and the browser regressions in the README.
2. Run `node scripts/website-release.mjs release` to generate a fresh directory under `build/oldskoolai/` containing `public/tools/ai-task-router/` and `receipt.json`. This command refuses dirty source. For review only, `candidate` permits local changes and marks the result ineligible for the Git gate. The free artifact omits Pages configuration, server code, credentials and the Jev endpoints.
3. Workspace Codex should arrange an immutable CI artifact identified by the approved Router commit and receipt digest. Pin the receipt separately from the website change. The website job should fetch that exact artifact and replace only the generated subtree in a clean staging workspace. Keep the receipt outside public. Reject unapproved changes to the protected digest, including a receipt in the submitted branch. Neither this publication job nor any repository setting has been enabled.
4. Claude can use the following automated import in a disposable, clean website CI workspace. The directory names below are supplied by the pipeline. Review the old subtree before replacement. Never use this against the active shared checkout.

```bash
set -eu
: "${ROUTER_SOURCE:?}" "${ARTIFACT:?}" "${SITE:?}" "${TRUSTED_RECEIPT:?}"
tool="$ROUTER_SOURCE/scripts/website-release.mjs"
node "$tool" verify "$ARTIFACT" "$TRUSTED_RECEIPT"
test -z "$(git -C "$SITE" status --porcelain)"
test -d "$SITE/public"
test ! -L "$SITE/public"
test ! -L "$SITE/public/tools"
test ! -L "$SITE/public/tools/ai-task-router"
mkdir -p "$SITE/public/tools"
if test -e "$SITE/public/tools/ai-task-router"; then
  backup="$(mktemp -d "$SITE/../previous-router.XXXXXX")"
  mv "$SITE/public/tools/ai-task-router" "$backup/"
fi
cp -R "$ARTIFACT/public/tools/ai-task-router" "$SITE/public/tools/"
node "$tool" verify "$SITE" "$TRUSTED_RECEIPT"
```

5. After authorized commit, make this independent command a required check on the actual candidate SHA, using a trusted copy of the tool and receipt. `node "$tool" verify-ref "$SITE" "$CANDIDATE_SHA" "$TRUSTED_RECEIPT"`. It reads Git objects, so untracked files cannot mask a missing deployment. It also checks the expected launch wiring, old-plans link, test and header. A refactor may need an explicit review of those checks. A passing local check does not install CI protection.
6. For the initial rescue only, omit the final receipt argument from both verification commands. This selects the pinned December receipt. See [release protection and exact scope](2026-12-30%20-%20Router%20Release%20Protection.md). The verified files are now preserved by website commit `8d606a5` and the Finance merge. No additional import is needed for this baseline.

### Website validation and promotion

1. Run the website governance check, typecheck, lint, tests and production build. Verify the manifest starts inside the router directory and its service worker has no control over other site pages.
2. Stage the approved site on the existing Vercel project. Keep `src/lib/supabase` in the source upload. Compare the build to the currently serving deployment before promoting. Avoid overwriting concurrent site changes.
3. In a fresh browser set the website’s diagnostic cookie before navigating and block the performance beacon. Check both launch pages, the exact published JS, CSS and illustration against the local files, offline reload and a private example. Use the full entry URL as `PLAYWRIGHT_BASE_URL` for the hosted browser tests.

For rollback, restore the previous verified website deployment if the site has not changed since the release. Otherwise isolate the router changes and stage the updated site again. Avoid reverting unrelated training site work.

## Historical Pages and desktop release notes

The earlier browser app was hosted at `https://ai-task-router.pages.dev/`, and the public Old Skool AI hub is live at `https://oldskoolai.com/ai-task-router/`. D16 updated the production app with the public impact insight panel, D17 added the desktop download readiness gate, D20 selected Windows Store/MSIX first, D21 added a self-signed Windows MSIX proof path, and D22 added the Partner Center identity template plus guarded Store manifest-prep command.

Desktop Chunk D7 records the release/security readiness packet. Desktop Chunk D8 records the local web/PWA release-candidate security pass. Desktop Chunk D9 records the first Cloudflare Pages hosted preview smoke. Desktop Chunk D10 adds a manual desktop technical-preview artifact lane. Desktop Chunk D11 records the [public launch master plan](2026-07-04-public-launch-master-plan.md). Desktop Chunk D12 records the [Old Skool AI hub handoff package](2026-07-04-old-skool-ai-hub-handoff.md). Desktop Chunk D13 records the [Cloudflare production launch smoke](2026-07-05-cloudflare-production-launch-smoke.md). Desktop Chunk D14 records the [public hub and cross-site link smoke](2026-07-05-public-hub-and-cross-site-link-smoke.md). D16 records the [public impact insight Cloudflare update](2026-07-05-public-impact-insight-cloudflare-update.md). D17 records the [desktop download readiness gate](archive/2026-07-05-desktop-download-readiness-gate.md). D20 records the [desktop public distribution decision](archive/2026-07-06-desktop-public-distribution-decision.md). D21 records the [Windows MSIX proof](archive/2026-07-06-windows-msix-proof.md). D22 records the [Windows Store trust prep](archive/2026-07-06-windows-store-trust-prep.md). Social launch, custom-domain work, live pricing fetches, exact public savings claims, and public desktop downloads remain separate gated chunks.

The current app is a local-first Vite/React static web app with a PWA install path. A production web artifact can be
created with:

```bash
npm ci
npm run build
```

The output is `dist/`.

The current MVP does not require a backend, server database, provider API credentials, OAuth, telemetry, or external storage.

The production web artifact includes:

- `manifest.webmanifest`
- `service-worker.js`
- Guided AI Labs PWA icons at `pwa/icon-192.png` and `pwa/icon-512.png`
- install metadata in `index.html`

The app does not perform local AI tool discovery and never has. The desktop track that would have was abandoned on 2026-07-26; see [ADR-0002](decisions/adr-0002-abandon-desktop-track.md).

## Historical environments

- `dev`: local Vite development server.
- `staging`: not created yet.
- `prod`: Cloudflare Pages production at `https://ai-task-router.pages.dev/`.

Future public hosting decision:

- primary host: Cloudflare Pages
- public source/release hub: GitHub
- current hosted preview: `https://preview-20260704-0c7b253.ai-task-router.pages.dev` for historical smoke evidence only
- canonical public hub: D12 recommends an Old Skool AI page/tab at `/ai-task-router/` with "use online" and future download choices, pending Linux-side route confirmation
- canonical app URL: `https://ai-task-router.pages.dev/`
- public link sources: `oldskoolai.com` is the main hub, with `guidedailabs.com` and `guidedaijourney.com` linking there after D14
- planned social link sources after owner approval: YouTube, Facebook, and LinkedIn

Prefer one app/tool destination linked from the Old Skool AI hub instead of three independent app copies. Use the [public launch master plan](2026-07-04-public-launch-master-plan.md), [Old Skool AI hub handoff package](2026-07-04-old-skool-ai-hub-handoff.md), [Cloudflare production launch smoke](2026-07-05-cloudflare-production-launch-smoke.md), and [public hub and cross-site link smoke](2026-07-05-public-hub-and-cross-site-link-smoke.md) as the controlling release map before adding social links.

## Historical Pages deployment steps

D9 created a Cloudflare Pages direct-upload preview for smoke testing. D10 adds technical-preview desktop artifact build machinery. D12 adds the Old Skool AI website handoff package. D13 deployed the production Pages URL through Wrangler direct upload. D14 published the Old Skool AI hub and cross-site links. D16 redeployed the same production Pages URL with the public impact insight panel from source `b4daec6`. D17 added a desktop artifact readiness gate without publishing installers. No custom domain, DNS change, social launch post, public GitHub Release, exact public savings claim, live pricing fetch, or public desktop download has been created.

Future hosted web/PWA release should use this shape:

1. Use the D11 public launch master plan as the release map.
2. Use the D12 Old Skool AI hub handoff for page copy, cross-site links, and rollback language.
3. Use the D8 evidence packet as the local release-candidate baseline.
4. Use the D9 hosted preview packet as the first Cloudflare Pages smoke baseline.
5. D13 accepted a documented Wrangler direct-upload release process for the first production web deployment.
6. Use canonical app URL `https://ai-task-router.pages.dev/` for the Old Skool AI hub online button.
7. Use build command `npm ci && npm run build`.
8. Use output directory `dist`.
9. Confirm the manifest, 192px and 512px icons, service worker, and install copy are present over HTTPS.
10. Confirm no provider calls, credentials, telemetry, hidden uploads, or computer-checking claims are present in the hosted web build.
11. Confirm HTTPS and canonical URL behavior.
12. Smoke test primary flows on desktop and mobile browsers.
13. Confirm rollback to a previous Pages production deployment before public launch.
14. Add social links only after the public hub smoke and owner approval pass.

Local production preview command:

```bash
npm run preview -- --host 127.0.0.1 --port 5184
```

If the hosted app is deployed under a subpath rather than a domain root, review Vite `base`, `manifest.webmanifest`
`start_url`/`scope`, service-worker cache URLs, and public link paths before release.

Run hosted Playwright E2E against the production URL:

```powershell
$env:PLAYWRIGHT_BASE_URL="https://ai-task-router.pages.dev"
npx playwright test
```

D9 caveat: Windows `curl.exe` and PowerShell `Invoke-WebRequest` hit a TLS handshake failure against the preview alias while Node HTTPS/fetch and Chromium succeeded. Retest normal browsers and the final custom domain before public launch.

## Historical Pages rollback

For future static hosting:

- keep the previous release artifact or previous site revision
- switch the web server, static host, or symlink back to the previous release
- remove public links if the issue affects user trust or data safety
- document the rollback in the active pathway or changelog

## Historical Pages validation

Before any public web release:

- `bash scripts/governance-preflight.sh`
- `npm audit --audit-level=moderate`
- `npm run test`
- `npm run build`
- `npm run scan:web-rc`
- local production preview check for `manifest.webmanifest`, `service-worker.js`, and both PWA icon sizes
- `npx playwright test` if E2E coverage exists
- manual browser smoke test on wide and narrow viewports
- no-secrets and no-hidden-network review
- Cloudflare Pages preview over HTTPS
- canonical URL, service-worker scope, and rollback check
