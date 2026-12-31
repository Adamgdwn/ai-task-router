# Your AI Guide integration contract

Last Updated: 2026-12-30T19:31:07-06:00
Status: draft
Owner: Router maintainer and OldSkoolAI website maintainer

## Scope and ownership

Proposed v1 for review. Adam approved production use for qualifying paid learners on December 30. The authenticated website integration has not been activated. No new billing or separate login is needed. The website owns authenticated transport, current course grants, resource authorization, abuse controls, provider key and usage enforcement. The Router owns question definitions, strict parsing, local policy and educational hints. Workspace Codex coordinates a pinned module version and the two release windows. Keep the public static Router independent and available offline.

The old optional demo in `src/ui/state/quickRoute.ts` uses `credentials: "omit"` and `/api/classify`. Its optional Pages function enforces a different quota and has no course check. Do not mount that function on OldSkoolAI or enable either legacy flag. The website receives a reviewed version of the pure question and parser code, not a second endpoint. Use the separate v1 client for the authenticated experience.

## Tested integration kit

From the Router repository run `node scripts/build-guide-kit.mjs`. It builds an isolated private ESM preview under `build/guide/`, checks a TypeScript consumer and writes a hash receipt. It leaves the free app and website unchanged. To transfer a local review copy, use `npm pack --offline --ignore-scripts --pack-destination <review-directory> ./build/guide/<generated-directory>`. The local package requires React 19 and pins the existing Zod dependency. Use a reviewed, pinned build for the website. The local preview is for integration checks only.

- Server import `@oldskoolai/guide/policy` exports `guideRequest`, `guideResponse`, `guideModelInput` and `interpretGuide`. On the website, validate with `guideRequest.safeParse(body)`, verify authorized scope, and reserve usage. Only then use `guideModelInput(parsed.data)` as the body for the [TypeSafe API](https://docs.typesafe.ai/api). The website owns provider transport. Pass the original validated kind and raw provider response to `interpretGuide(kind, raw)`. Reconcile its `tokens` privately and return only `result`. Never log thrown schema details. Recheck grant validity if access can change during a check.
- Client import `@oldskoolai/guide/client` exports `YourAiGuide` and `GuideProps`. Import `@oldskoolai/guide/guide.css` once. Mount from a client wrapper. Pass `access="standard"`, `"available"` or `"assessment"` from the website, a verified context and a known internal `returnPath`. Use `localOnly` when external processing is barred. Supply `resourceFor` to resolve only a server-approved resource from an allowed label and `onChoose` for an explicit handoff. Do not pass text through a URL, navigation log or analytics. Keep the website bridge disabled until permission is confirmed.
- In the standalone repository `src/guide/RouterGuide.tsx` adapts the choice to the existing local Router controller without populating it with saved work. The exercise shell under `src/tests/guide` is test-only. Its access toggles are fictional. The live free bundle imports neither component.
- For mock-only evaluation, `node scripts/check-guide-preview.mjs` starts and stops a loopback test server and intercepts all Guide requests. Set `GUIDE_WEBKIT` to an available Playwright WebKit executable to add that engine. Never attach a production credential to the fixture.

This is a preview of the contract. A clean, pinned module build, approved host integration, updated disclosures and separate authorization for paid tests remain necessary.

## Eligibility and context

The signed-in website passes display eligibility and a permitted lesson reference to the component. This only controls visibility. On **every** POST resolve the user with the existing Supabase server session, verify origin/CSRF, and recheck the current grant before spending. Reject unknown/expired sessions. No API key, user ID, paid flag, account type or login token in the JSON. A learner need not own a separate subscription or provider account.

| Grant | Enhanced assistance |
|---|---|
| Anonymous, free registration, preview-only lessons | No. Keep local routing available. |
| Qualifying individual purchase | Yes for the owned course. |
| Paid team place | Yes after the learner has successfully claimed access. A code or pack purchase alone cannot qualify a learner. |
| Assigned qualifying paid seat | Yes after an active qualifying grant. Distinguish trial/admin/test access explicitly. |
| Board purchase | Yes for Board. It does not grant workplace content. |
| Revoked or refunded | Deny against that grant immediately, including old sessions. Preserve any separate valid grants within their scope. |

Use `getCurrentUser()` and existing course checks including `hasTrackAccess` for known track IDs. Verify lesson membership in the server catalog, including Board and legacy rights. A free preview, a checkout redirect or a selected track does not prove paid access. Without lesson context require at least one verified qualifying grant and return general guidance only. Deny unknown IDs, invalid combinations, assessment contexts and inaccessible tracks, including other tracks owned by a different person. The inspected checkout webhook handles success. Claude must confirm a reliable revocation/refund path, including assigned seats and old metadata, before approval. Fail closed if eligibility cannot be established.

## One explicit request

`POST /api/ai-guide/v1/check` over HTTPS on the same origin. Send the website's session cookie via `credentials: "same-origin"`, `Content-Type: application/json`, `Idempotency-Key: <fresh UUID v4>`, no referrer, no redirect, no cache. The site checks exact origin and its normal CSRF controls, refuses cross-site credentialed access and enforces a streamed 4096-byte body cap before parsing. One request per click, no background submission. v1 uses strict objects throughout. Reject extra or ambiguous fields.

| Field | Type and rule |
|---|---|
| version | Required integer 1. |
| kind | Required `choose`, `prompt`, `safety`, `stuck` or `next`. |
| consent | Required literal true for this exact check after disclosure and preview. Changing text, purpose or context invalidates it. |
| sensitivity | Required literal `public`. All other material stays local. |
| description | Required single short, learner-selected public summary, 1–600 UTF-16 code units after trimming. Never prefill course answers or attach documents. For prompt checks use a fictional or redacted practice example. |
| context | Optional strict object containing both `track` and `lesson`, each a lower-case ASCII slug up to 80 characters. Website only. Omit for standalone checks. |

The site validates `guideRequest` and applies the same exclusions as the browser before any call. Never trust consent or sensitivity flags alone. Only the public description is in provider state. Do not send course IDs, progress, lesson text, answers, documents, learner identity, inventory, stored records or URLs. The website keeps the authorized lesson/resource map local to its own UI. A response can select only a predetermined learning action. Lesson lookup, progression and gating are deterministic. Never let learner input or model output select a link or override a restriction.

## Example exchange with fictional data

Request header `Idempotency-Key: 13ca4072-1e6a-4bb0-96ef-a5ae856bc391`

```json
{"version":1,"kind":"choose","description":"Compare two imaginary suppliers for a school garden.","consent":true,"sensitivity":"public"}
```

HTTP 200

```json
{"version":1,"kind":"choose","status":"ok","label":"analysis","current":false,"citations":false}
```

A separate click on a fictional practice lesson, using a fresh key

```json
{"version":1,"kind":"prompt","description":"Write an update for the fictional Cedar Fair.","context":{"track":"work-marketing","lesson":"practice-brief"},"consent":true,"sensitivity":"public"}
```

HTTP 200

```json
{"version":1,"kind":"prompt","status":"ok","label":"audience"}
```

## Response and model boundary

All JSON responses use `Cache-Control: private, no-store`. Successful decisions have exactly `version: 1`, matching `kind`, `status: "ok"`, and one allowed `label`. Only choose includes the two required evidence booleans. No generated prose, URLs, confidence claims or hidden instructions.

| Kind | Allowed labels and interpretation |
|---|---|
| choose | writing, synthesis, planning, analysis, coding, research, review, slides, table, prompt. Merge current and citations conservatively with local evidence needs. Local tool inventory, budget and permission gates still decide. |
| prompt | goal, audience, context, format, constraints, verification. Identify one improvement and ask the learner to supply it. |
| safety | privacy, authorization, stakes, verification. Give a caution, never clearance. Sensitive content and high-risk use stay local before classification. |
| stuck | terminology, example, first_step, verification. Offer a hint or an approved resource for that learner. |
| next | practise, compare, verify, reflect. Use the learner's explicit practice goal. With no text the website can deterministically suggest the next permitted uncompleted exercise without a provider call. |

For uncertain or unsupported input return HTTP 200 `{"version":1,"kind":"prompt","status":"unclear"}`. The pinned `jev-1.16.0` request uses one Choice, a fit check and, for choose, evidence questions. Only accept a valid top choice with probability ≥0.72, confidence ≥0.55 and fit ≥0.8. Ties, low fit or explicit unclear abstain. Evidence flags require ≥0.8. These are starting heuristics, not measured reliability guarantees. They do not authorize data transfer, grant access, grade answers or clear risk. Provider output is untrusted. Reject malformed responses and mismatched kinds. Use local help instead of retries.

## Failures and limits

Errors contain only `version` and `error`. For example HTTP 429 with header `Retry-After: 120` and body `{"version":1,"error":"limit"}`. Retry-After is a positive number of seconds. Do not disclose other learners, quotas, grant records or provider diagnostics.

| HTTP | Error | Website and client behavior |
|---|---|---|
| 400, 413, 415, 422 | invalid | Malformed, oversize, wrong type, wrong version or blocked input. No provider request. |
| 401 | session | No verified session. Show free route, allow normal sign-in on the website. |
| 403 | forbidden | No valid grant, unsafe origin, assessment or scope mismatch. Never use the old unguarded endpoint. |
| 409 | duplicate | One in-flight check per user. Reject repeated key or concurrent submission without another charge. |
| 429 | limit | Per-user or global cap. Give Retry-After and local guidance. |
| 502, 503, 504 | unavailable | Provider failure, disabled feature, budget store unavailable or timeout. Use local fallback. |

Server times out by 3.5 seconds for the provider. Browser stops at 4.5 seconds. No retries or queued offline sends. Reserve usage atomically before calling, reconcile against input tokens, keep unknown outcomes reserved and never store prompt bodies or answers in logs, analytics or traces. Use a per-user idempotency marker with a limited lifetime. Clear the draft consent after every check. Cancel stale responses. V1 clients ignore unknown response variants safely. Use a new path and schema version for incompatible changes. Keep a server kill switch independent of the website and Router rollbacks.

## Integration tests that Claude must run

1. Exercise each row of the grant table with real session verification in a non-production test environment and fake provider. Test valid, expired, revoked, refunded, pending claim, cross-track, nonexistent lesson, preview and assessed contexts. Check provider call counts, including a stale open tab after revocation.
2. Reject absent/false consent, unexpected keys, forged identity or authorization flags, unsafe origin, large and chunked bodies, private data and attachment attempts. Verify no sensitive body in logs, URLs or telemetry. Check real session cookies never reach TypeSafe.
3. Race two tabs on the last credit and repeat a key. Check per-day reset, global stop, provider 429, timeout, malformed output, no automatic retry and zero charge on preflight rejection.
4. On a staging site use mock responses for all five kinds, uncertainty, fallback, offline use and interrupted navigation. Test keyboard, mobile wrapping, screen-reader status, return-to-course links and no assessment answers. Re-run the free website baseline independently. The Router tests do not prove website enforcement.

See [the Guide evaluation and rollout notes](2026-12-30%20-%20Guide%20Evaluation.md). Relevant references include [Supabase getUser](https://supabase.com/docs/reference/javascript/auth-getuser), [OWASP authorization checks](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), and TypeSafe's [Choice](https://docs.typesafe.ai/primitives/choice), [Noul](https://docs.typesafe.ai/primitives/noul) and [confidence](https://docs.typesafe.ai/confidence) guidance.
