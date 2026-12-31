# Risk Register

Last Updated: 2026-12-30T18:07:59-06:00
Status: active
Owner: Project Owner

## Current Risk Classification

- Tier: low for v0.2 browser MVP
- Owner: Project Owner
- Last reviewed: 2026-12-30T07:23:41-06:00

The owner-selected low / level 1 baseline is unchanged for the local app. A hosted, metered classifier adds data transfer and abuse risks. Review the classification, retention policy, host logging, edge controls and cost allowance before enabling that service.

## Key Risks

| ID | Risk | Likelihood | Impact | Controls | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| R-001 | User misunderstands recommendations as actions already completed. | Medium | Medium | Plain-language no-execution copy, route cards explain user action required, no provider connections. | Project Owner | Open |
| R-002 | User enters sensitive task details into browser-local storage or exports. | Medium | Medium | Local-first boundary, user-triggered exports, sensitivity warnings, no hidden upload. | Project Owner | Open |
| R-003 | Visitors may misunderstand what stays local. | Medium | Medium | The default app and saved plans stay in the browser. Explain the single public-description check in the opt-in form and Help. Review the public hub and privacy notice before hosted activation. No file uploads, local discovery or background calls. | Project Owner | Open |
| R-004 | Desktop app could feel invasive if it inspects local tools or folders without clear consent. | Medium | High | Closed 2026-07-26T09:31:44-06:00. The desktop track was abandoned; see [ADR-0002](../decisions/adr-0002-abandon-desktop-track.md). The code, shell, and packaging path this risk described no longer exist. Kept as a record, not an open control. | Project Owner | Closed - not applicable |
| R-005 | Unsigned or poorly explained desktop installers could undermine user trust or trigger platform warnings. | Medium | High | Closed 2026-07-26T09:31:44-06:00. The desktop track was abandoned; see [ADR-0002](../decisions/adr-0002-abandon-desktop-track.md). The code, shell, and packaging path this risk described no longer exist. Kept as a record, not an open control. | Project Owner | Closed - not applicable |
| R-006 | Local model discovery could leak private path or model details in logs, screenshots, or support reports. | Medium | Medium | Closed 2026-07-26T09:31:44-06:00. The desktop track was abandoned; see [ADR-0002](../decisions/adr-0002-abandon-desktop-track.md). The code, shell, and packaging path this risk described no longer exist. Kept as a record, not an open control. | Project Owner | Closed - not applicable |
| R-007 | Public website or social links could launch before the web/PWA release and cybersecurity gates pass. | Medium | High | D7 release/security readiness packet held public launch; D8 local release-candidate evidence passed; D9 hosted preview passed; D13 production URL `https://ai-task-router.pages.dev/` passed hosted smoke; D14 published and smoked the Old Skool AI hub, public security route, and Guided AI Labs / Guided AI Journey links. Social posts remain a separate owner-approved chunk. | Project Owner | Controlled for D14; social launch held |
| R-008 | Three independent public app copies could create service-worker, cache, version, and support drift across domains. | Medium | Medium | D13 selected one canonical Cloudflare Pages production URL, `https://ai-task-router.pages.dev/`, to be linked from `oldskoolai.com`, `guidedailabs.com`, and `guidedaijourney.com`; duplicate app deployments need explicit service-worker scope and rollback review. | Project Owner | Controlled for D13 |
| R-009 | Names, modes and API estimates drift. | High | Medium | Review every 90 days and after provider changes. The December review supersedes the old Sonnet promotion. Review again by 2027-03-30. See the model registry and methodology. | Project Owner | Open |
| R-010 | Impact figures could be read as a bill, a measurement, or a guarantee rather than an estimate. Dollar figures are API-equivalent per-token estimates against reviewed public list prices; energy figures are order-of-magnitude estimates from public inference anchors with a nonzero floor for manual and local work. Both age with the same catalog as R-009. | Medium | Medium | One vocabulary is fixed across app and docs: "if you were paying per token" for the API-equivalent figure, "added to your bill" for what a metered account is charged, and no use of "saved", "savings", or "avoided" for money. Every figure carries its basis and caveats on screen; `docs/2026-07-05-impact-estimator-methodology.md` is the source of truth. Anchors live once, in `modeEstimateProfile`, and a new anchor needs a cited source rather than an invented value. Known open gap: the Gemini benchmark understatement. | Project Owner | Open |
| R-011 | A visitor could mislabel private text as public, submit misleading instructions or consume the shared quota. | Medium | High | Disabled by default. Per-task consent and length and content checks on both sides, no sources, fixed schema, server-only key, daily aggregate limit, no automatic retries, local fallback. Screening can miss sensitive text. Same-origin checks are not authentication. | Project Owner | Open before hosted activation |
| R-012 | A future website branch omits or overwrites generated files. | Medium | High | Website main and Finance contain the verified baseline. The standalone revision guard must be run for every candidate. | Website and workspace owners | Partially mitigated. Required CI gate pending. |
| R-013 | A paid preview sends private content, assists assessments or spends after revocation. | Medium | High | Keep disabled, minimize inputs, verify active access per request, exclude assessed work, enforce caps and test outage behavior. | Website and Router owners | Open until an approved end-to-end pilot. |
