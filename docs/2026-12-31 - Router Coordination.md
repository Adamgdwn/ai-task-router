# Your AI Guide 1.2.0 and free Router handoff

Last Updated: 2026-12-31T13:59:55-06:00
Status: staged for coordinated website integration
Owner: Router maintainer

## Copy for Claude Code

When the current website work is ready, integrate both artifacts from Router `6b900c6`. Verify `build/handoff/6b900c6/SHA256SUMS` before import. Keep the Guide switch off. The lesson wrapper already supplies the initial mode and hints. Keep prompt practice local and enforce `pilotKinds` plus website scope on the server before reserving usage. Test a direct prompt POST for 403, no reservation and no provider call. Preserve the old Pages link. Coordinate one website release with Workspace Codex after review. Leave the offline workday experiment out of the website.

## Pins and rollback

The sole source for these two artifacts is the Agent Picker Tool repository at `6b900c68e3c6d92874fb946fdc3485bb076820e8`. Generated files are local in `build/handoff/6b900c6/`. Run `sha256sum -c SHA256SUMS` in that folder and inspect `tar -xOf oldskoolai-guide-1.2.0.tgz package/receipt.json`. Only the archive and the generated app belong on the website. Keep test data, receipts and the offline preview outside the public tree.

| File | SHA-256 |
|---|---|
| `oldskoolai-guide-1.2.0.tgz` | `4eeaec7bbaa0de34d2c047691ab557f645189c819f9008928ccff58705a54f83` |
| `router/receipt.json` for 17 files | `55eb7914fc6e231bb3b228f157e8da965d4d992649bb7c8c51d2811389638528` |

For another computer, check out the full pin cleanly, use Node 24.19.0 and run `npm ci`, `node scripts/build-guide-kit.mjs --release` and `node scripts/website-release.mjs release`. The commands print the generated paths. Compare the archive and static receipt against the table. Two clean builds produced identical output here. There is no per-computer service, provider key or configuration change for the Router.

The website commit `e7287a881c30b778af3b117f86c856d78fe3b4e4` matched the previous Router `3fd007b` for all 17 files and Guide 1.1.1 archive digest `92b31fed47cff10654b2f0fcb6c29f771495bf33d8d1fd4fb9517a2651847677`. The previous static receipt digest was `0046cf6ec6b7a4f48c28cfe692a75721ec74dae7b1753ff029d2c39381194056`. Check for newer website work before integrating. If rollback is needed, disable enhanced calls and revert only the relevant package, lockfile entries and full static set to the last verified version. Preserve unrelated website changes.

## Integration checks

1. Workspace Codex should identify one website integration branch and record both pins in the coordinated release. Keep the website team in control of publishing, eligibility, costs and any later activation. The Router repository remains the build source during consolidation.
2. Pin `file:vendor/oldskoolai-guide-1.2.0.tgz` and regenerate the website lockfile. Verify both client and policy resolve to the new version. Keep the existing `hintFor` and `initialKind` props. Follow the [contract](2026-12-30%20-%20Your%20AI%20Guide%20Contract.md#scope-in-120). The UI defaults to local prompt practice. Version 1 still parses all four kinds. In `src/app/api/ai-guide/v1/check/route.ts` import `pilotKinds` from `@oldskoolai/guide/policy` and reject excluded kinds after validation and before reservation. Apply the same or narrower list to the wrapper. Scope by course and lesson on the server. For a limited pilot, reject missing context.
3. Check denied, refunded, revoked and expired access, duplicate requests, per-user and global limits, privacy disclosure, assessment exclusions, no unwanted logging and zero calls for prompt practice. Test with simulated provider responses. Keep paid Marketing and the anonymous demo disabled. The [comparison](2026-12-31%20-%20Router%20Research%20and%20Validation.md#nine-work-areas-on-december-31) fell short on prompt accuracy. Fresh independent examples are needed for tool choice. Review any activation separately.
4. Import the complete generated `router/public/tools/ai-task-router/` directory. Preserve hub wording, historic Pages access for saved plans, artwork, offline scope, headers and lesson return. From Router run `node scripts/website-release.mjs verify-ref "<website>" HEAD build/handoff/6b900c6/router/receipt.json` against the proposed website commit. After deployment check both public URLs and compare every asset’s returned size and digest with the release. Follow website diagnostic traffic rules. Include human review of legibility, price wording and the path back to a lesson.

## Evidence and boundaries

442 unit tests, 9 script tests, 15 browser workflows and 324 mobile routing cases passed. The scan and both bundle budgets passed. The optional build has little remaining raw size margin. A mounted free build worked offline on mobile, retained its safe lesson link and rejected an external return. Chromium, Firefox and WebKit exercised the extracted Guide with simulated replies. The separate offline preview worked at 320, 390 and 1280 pixels.

At website revision `e7287a8`, 247 endpoint and job tests passed with the extracted 1.2.0 policy substituted locally. The shared request validator accepted all 36 existing lesson examples. The comparison checked all 88 single-example inputs against the packaged policy without calling the provider again. These tests do not cover a new server allowlist, a deployed installation, live sessions or learning outcomes. The Router session made no website edits or production changes.
