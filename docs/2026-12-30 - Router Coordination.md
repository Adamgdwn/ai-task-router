# Your AI Guide 1.0.0 handoff

Last Updated: 2026-12-30T21:49:24-06:00
Status: active
Owner: Router maintainer

## Pinned files for Claude Code

Begin in the Agent Picker Tool repository. The local transfer directory is `build/handoff/d1075d2/`. Generated files are outside Git. No website source, settings, database or deployment changed in this work.

| Item | Pin |
|---|---|
| Router source | `d1075d288791a1deaaa4584d052153773731fb21` |
| Guide archive | `oldskoolai-guide-1.0.0.tgz` |
| Archive SHA-256 | `18b5cc074303b5b5ab209a51fcc5c6fa85e0c1d8a3d5d60cf5b394d51babeab6` |
| Free site output | `router/public/tools/ai-task-router/` with 17 assets |
| Free receipt | `router/receipt.json` SHA-256 `172d721e8df9828b9f96ece841c7c5ce9a8e9c012fb11903820af45ba784b971` |
| Test totals | `evaluation.json` contains aggregate counts only |

Run `sha256sum -c SHA256SUMS` in the transfer directory. Compare the digest against this note. Inspect `tar -xOf oldskoolai-guide-1.0.0.tgz package/receipt.json`. Both artifacts were built twice with identical bytes from a clean checkout of the source pin, using Node 24.19.0 and the committed npm lock. Rebuild at that exact commit with `npm ci`, `node scripts/build-guide-kit.mjs --release` and `node scripts/website-release.mjs release`. A later documentation commit will produce a different receipt.

## Website integration

1. In the Paid Access worktree, replace the preview dependency with the verified local archive under `vendor/`. Pin `file:vendor/oldskoolai-guide-1.0.0.tgz` and review the lock, including Zod 4.6.7. Remove the old preview from deployment. The [contract](2026-12-30%20-%20Your%20AI%20Guide%20Contract.md) covers imports, examples and failure handling.
2. Keep four remote kinds. Remove the runner’s `fits` read and comparison and the provider mock’s `fits` entry. The endpoint test expecting 422 for 649 characters in prompt mode now needs to expect success. Test 1,201 for refusal and keep the 600 limit for other modes. Reject `next` before reserving quota. Supply the next permitted lesson through `nextLesson` or render the link in the website. The example context is `work-marketing` and `first-prompts`.
3. On lesson links append `#returnTo=` plus `encodeURIComponent(pathname)` to the base Router address. Never add learner text. Use the new free bundle for the return link. Preserve the hub, previous [Pages plans](https://ai-task-router.pages.dev/), entry header and worker scope. Coordinate the static asset switch separately with Workspace Codex. Verify the proposed website revision with `node scripts/website-release.mjs verify-ref "<website>" HEAD build/handoff/d1075d2/router/receipt.json`. Keep the current approved receipt for rollback.
4. Before enabling, enforce assessed activity exclusions server-side, including “Check what comes back”. Keep the Guide absent there. Recheck grants, revocations, consent and the limits with the new package. Cover the actual stored usage fields in the privacy notice, including track, outcome and hashed replay key. Check the full HTTPS origin including scheme and host before accepting requests. The draft migration prunes rows during enabled reservations. Verify independent deletion after 40 days even while idle or disabled. Do not log text or answers. Confirm the provider disclosure and test the switch. Keep the older anonymous demo off.
5. Roll back by disabling enhanced checks, retaining free guidance and restoring the last verified website static set together with its receipt. Keep the old preview out of production.

## Verification

381 unit tests, 9 script tests, 14 Chromium workflows and 240 routing examples passed. Three browser engines exercised the Guide with simulated responses. The mounted free bundle passed mobile and offline checks. The [fictional provider evaluation](2026-12-30%20-%20Guide%20Evaluation.md) met every preset threshold. A temporary copy of the website endpoint tests with revised fixtures and extra cases passed 41 checks against the actual draft handler and pinned package. Sessions, reservations and provider were simulated. The website suite itself still needs updating. No integrated production or real learner tests ran.
