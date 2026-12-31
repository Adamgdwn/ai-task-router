# Your AI Guide 1.1.1 and free Router handoff

Last Updated: 2026-12-31T13:35:19-06:00
Status: ready for website integration
Owner: Router maintainer

## Pins for Claude Code and Workspace Codex

Use the Agent Picker Tool repository at `3fd007b5650aac47f047244f3959d3379690ebab`. The local transfer folder is `build/handoff/3fd007b/`. Generated files stay out of Git. The website continues to own release, scope, access, usage and credentials. No website edits, production rollout or repository move in this handoff.

| File | SHA-256 |
|---|---|
| `oldskoolai-guide-1.1.1.tgz` | `92b31fed47cff10654b2f0fcb6c29f771495bf33d8d1fd4fb9517a2651847677` |
| `router/receipt.json` for 17 files | `0046cf6ec6b7a4f48c28cfe692a75721ec74dae7b1753ff029d2c39381194056` |
| `cases-marketing.json` for reference only | `56e9cb765ac17942837629da1ae12375300e4b21b8674f6774155774a478cf42` |

Run `sha256sum -c SHA256SUMS` in that folder. Inspect `tar -xOf oldskoolai-guide-1.1.1.tgz package/receipt.json`. A different computer can rebuild at the exact pin with a clean checkout, Node 24.19.0, `npm ci`, `node scripts/build-guide-kit.mjs --release` and `node scripts/website-release.mjs release`. The generated directories are printed. The evaluation file lives in `src/tests/guide/`. Two clean builds produced identical archives and static assets.

## Website steps

1. Coordinate the release branch with Workspace Codex. Pin the archive under `vendor/` as `file:vendor/oldskoolai-guide-1.1.1.tgz`. Review the dependency lock and check both the server policy and the client resolve to that package. The [version 1 contract](2026-12-30%20-%20Your%20AI%20Guide%20Contract.md) still applies.
2. In the website client wrapper pass the approved lesson hints via `hintFor={({ label }) => hints?.[label]}` and set `initialKind="prompt"` for a drafting step or `"safety"` for a sharing exercise. Keep the existing resource link if useful. The consent notice now covers all usage fields. Keep the privacy link and remove any duplicated wording after review. Do not pass learner drafts to the component. Omit the form from assessed steps. The endpoint cannot know the current step from the lesson ID. Validate the shared request before any reservation, enforce scope independently, and allow fixed labels only.
3. Run integrated tests with the website lockfile and simulated provider. Verify the lesson-specific hint, general tip, eight-part self-check, grant changes, inactive courses, expiry and keyboard use. Reconfirm that only the learner-approved public example reaches TypeSafe. Do not activate paid Marketing. The [trial](2026-12-31%20-%20Router%20Research%20and%20Validation.md) missed the prompt accuracy and choice criteria. Gate any future pilot by course on the server and in the UI. Get Adam’s authorization before a production key or switch change.
4. The free bundle can ship independently. Import the complete generated `router/public/tools/ai-task-router/` directory. Preserve the hub, earlier Pages link, artwork, service-worker scope, headers and return fragment. From the Router checkout run `node scripts/website-release.mjs verify-ref "<website>" HEAD build/handoff/3fd007b/router/receipt.json` against the proposed website commit. After deployment compare the returned bytes for every asset. Follow the website diagnostic traffic rules.
5. Roll back by disabling enhanced checks and restoring the previous verified package, lockfile and full static set as appropriate. The [previous pin](2026-12-30%20-%20Router%20Coordination.md) is `d1075d2`. The website’s `dc4a3ca` revision matched its 17 static files. Keep both earlier and new pins reproducible.

## Evidence and scope

435 unit tests, 9 script tests, 14 browser workflows and 294 mobile routing checks passed. The release scan, size limits, offline subpath, artwork check and three simulated Guide browser engines passed. On website revision `e67ae69` 247 endpoint and job tests passed with the extracted 1.1.1 policy substituted locally. All 36 sample prompts passed including six Project Management examples. No website dependencies were changed. The host tests simulate provider and session behaviour. Production access and the learner experience with the new website wiring have not been tested.

Only the approved 26 fictional Marketing checks used Jev. The extracted 1.1.1 policy matched the tested 1.1.0 policy byte for byte. The final changes added a local self-check. No learner data or extra calls were used.
