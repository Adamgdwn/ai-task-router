# Your AI Guide integration contract

Last Updated: 2026-12-31T23:38:10-06:00
Status: active
Owner: Router maintainer and OldSkoolAI website maintainer

## Scope and ownership

Package 1.3.0 adds optional lesson matching for “I’m stuck”. It preserves the version 1 endpoint, request fields and existing label mode. The original package was 1.0.0. This file keeps its established path for existing website references. Adam approved production use for qualifying paid learners on December 30. No new billing or separate login is needed. The website owns authenticated transport, current course grants, resource authorization, abuse controls, provider key and usage enforcement. The Router owns question definitions, strict parsing, local policy and educational hints. Workspace Codex coordinates a pinned module version and the combined website release. Keep the public static Router independent and available offline.

The old optional demo in `src/ui/state/quickRoute.ts` uses `credentials: "omit"` and `/api/classify`. Its optional Pages function enforces a different quota and has no course check. Do not mount that function on OldSkoolAI or enable either legacy flag. The website receives a reviewed version of the pure question and parser code, not a second endpoint. Use the separate v1 client for the authenticated experience.

## Tested integration kit

Run `npm ci` from a clean checkout of the approved Router revision, then `node scripts/build-guide-kit.mjs --release`. This checks the package against a TypeScript consumer and creates a private ESM tarball and `SHA256SUMS` in `build/guide/v1-*-package/`. Verify with `sha256sum -c SHA256SUMS` there and compare with the separately supplied digest. The enclosed `receipt.json` must show the expected commit, version, lockfile digest, file hashes, `dirty: false` and `previewOnly: false`. Pin the verified archive with a file dependency and commit the website lockfile after review. React 19 is a peer. Zod is pinned to 4.6.7. The default command without `--release` creates only a local preview.

- Server import `@oldskoolai/guide/policy` exports `pilotKinds`, `guideRequest`, `guideResponse`, `guideModelInput` and `interpretGuide`. On the website, validate with `guideRequest.safeParse(body)`, verify authorized scope, construct the input and reserve usage against its size before sending it to the [TypeSafe API](https://docs.typesafe.ai/api). The website owns provider transport. Pass the original validated kind and raw provider response to `interpretGuide(kind, raw)`. Reconcile its `tokens` privately and return only `result`. Never log thrown schema details. Recheck grant validity if access can change during a check.
- Client import `@oldskoolai/guide/client` exports `YourAiGuide` and `GuideProps`. Import `@oldskoolai/guide/guide.css` once. Mount from a client wrapper. Pass `access="standard"`, `"available"` or `"assessment"` from the website, a verified context and a known internal `returnPath`. Use `localOnly` when external processing is barred. Supply `resourceFor` to resolve only a server-approved resource from an allowed label and `onChoose` for an explicit handoff. Do not pass text through a URL, navigation log or analytics. The website team controls the existing switch and eligibility.
- In the standalone repository `src/guide/RouterGuide.tsx` adapts the choice to the existing local Router controller without populating it with saved work. The exercise shell under `src/tests/guide` is test-only. Its access toggles are fictional. The live free bundle imports neither component.
- For mock-only evaluation, `node scripts/check-guide-preview.mjs` starts and stops a loopback test server and intercepts all Guide requests. Set `GUIDE_WEBKIT` to an available Playwright WebKit executable to add that engine. Never attach a production credential to the fixture.

### Prepared answers in 1.3.0

Only `stuck` can use prepared questions. Without a list the four existing labels and their thresholds still apply. Keep the v1 browser body unchanged. Both policy functions accept the same optional `{ questions?: readonly PreparedQuestion[] }`. A `PreparedQuestion` has exactly `id` and `question`. Reject extra fields, duplicate ids, `none`, ids outside `/^[a-z0-9][a-z0-9-]{0,39}$/`, blank lines and lines over 240 UTF-16 code units. Supply 1–60 entries when using a list. Omit the option for the original label mode.

After validating consent, kind, current access and lesson membership, look up this lesson’s approved entries on the server. Include only shared questions relevant to the current page. Keep one immutable list for both calls. Construct the input **before** calculating the token reservation. An invalid list should fail locally before any reservation or network call. Never log parser errors, raw text, returned ids or answer content.

```ts
import { guideModelInput, interpretGuide, type PreparedQuestion } from "@oldskoolai/guide/policy";

const questions: PreparedQuestion[] = rows.map(({ id, q, also }) => ({
  id, question: q + " (Also: " + also + ")",
}));
const options = { questions };
const input = guideModelInput(parsed.data, options);
// Reserve against the whole input and make the existing single server call.
const { result, tokens } = interpretGuide("stuck", raw, options);
```

For this mode the provider receives the reviewed learner text in `state.question` and one [Choice](https://docs.typesafe.ai/primitives/choice) named `pick`. Its criteria contain only ids, question lines and the reserved `none` option. Lesson wording may reveal the topic. Update the website privacy notice and ensure learners see the new consent before using this mode. Never send the answer text or accept questions from the browser. Resolve answers from approved local content for this same lesson, including when different lessons reuse an id.

The website returns only `result` as JSON with `version: 1` and `kind: "stuck"`. Use `tokens` privately for reconciliation. An invalid distribution, unexpected id or missing choice is a provider failure. The model's separate confidence field does not set the thresholds.

| Condition, in order | Result fields | Presentation |
|---|---|---|
| Top choice is an answer with probability at least 0.60 | `status: "ok", answer: "a7"` | Show its question and answer. |
| Otherwise, `none` is below 0.75 and any answer reaches 0.10 | `status: "near", answers: ["a7", "page-length"]` | Up to three qualifying ids, best first. Ties follow list order. Keep even one suggestion folded. |
| Otherwise | `status: "unclear"` | Show `noAnswer` when supplied, otherwise the existing general tip. |

The website must handle `near` explicitly in usage reporting. Record a shortlist separately from a confident match. Reconcile the tokens in all three cases. A 1.2.0 client rejects the new id responses and falls back to a general tip.

```tsx
import { YourAiGuide, type GuideProps } from "@oldskoolai/guide/client";

// Use only this authorized lesson's display rows. Keep aliases on the server.
const byId = new Map(rows.map(({ id, q, a }) => [id, { title: q, text: a }] as const));
const hintFor: GuideProps["hintFor"] = decision =>
  decision.answer !== undefined ? byId.get(decision.answer) : hints[decision.label];

<YourAiGuide access="available" context={{ track, lesson }} initialKind={initialKind}
  hintFor={hintFor}
  noAnswer="None of our answers fits that. Open ‘Stuck?’ beside the documents to see them all, or try other words." />
```

The client calls `hintFor({ kind: "stuck", answer: id })` once per returned id. Return a title and text, plain text, or undefined. The client omits missing matches and uses the no-match fallback if none resolve. Opening a suggested title is local. Consent wording changes for `stuck` only. Retain the current privacy screen, local prompt practice, assessment protection and free Router.

### Scope inherited from 1.2.0

The v1 protocol still describes four possible kinds. This release keeps **Check my prompt** local by default for everyone. Only `choose`, `safety` and `stuck` appear in the frozen `pilotKinds` export. A supported kind does not grant a learner permission or authorize rollout. When disabled, keep the website switch off. In a narrower trial require a permitted course, lesson and kind. A context-free request must never bypass a trial limited to specific lessons.

Claude Code should enforce this on the server immediately after successful parsing and **before** preparing provider input, reserving usage or contacting TypeSafe. Import `pilotKinds` from `@oldskoolai/guide/policy`. Retain the website’s own grant, switch, scope and budget checks. A forged or outdated client can send a valid v1 prompt directly.

```ts
if (!pilotKinds.includes(parsed.data.kind)) return refuse(403, 'forbidden');
```

On the client, omit `remoteKinds` for the defaults or pass a narrower list, including `[]` for device-only help. Use the same approved subset on the server. Override all four only in a mock fixture. A change of scope cancels outstanding requests and clears the form and consent. Eligibility and consent still apply separately.

The local prompt exercise looks only for explicit lesson headings at the start of lines. Empty fields and simple placeholders such as `___` and `TBD` get a question first. Job takes priority. A learner can pick any of eight parts and move to the matching text or append a blank heading. The form never fills an answer. It does not require every part, infer factual accuracy or certify that a prompt is complete.

### Lesson-specific help from package 1.1.0

Both new props are optional. The host selects a starting kind through `initialKind`. A missing or invalid value opens `choose`. Prefer `prompt` for drafting, `safety` for a sharing decision and `stuck` when the learner opens a hint. The learner can still switch. A changed host default, lesson, access, return path or local-only setting resets the form and cancels pending work. Editing the text or switching the menu clears consent and the previous answer. Never prefill text.

In label mode the host can pass `hintFor` in the client wrapper. It receives only a validated `stuck` decision. Resolve the label against approved material for this lesson. The string replaces the general sentence. Empty or missing text uses the built-in tip. The existing `resourceFor` link works independently. Omit it if it would repeat the same hint. A refusal, uncertain answer or general tip never selects a lesson hint.

```tsx
<YourAiGuide
  access="available"
  context={{ track, lesson }}
  initialKind="prompt"
  hintFor={({ label }) => hints?.[label]}
/>
```

Keep the six machine labels. Learners see Job or Why for `goal`, Reader for `audience`, Shape for `format` and Limits for `constraints`. The `verification` label points to a separate check after the answer. For an experimental `context` reply, ask which detail matters and offer all eight parts. That broad label was unreliable in the second trial. A label suggests one area to consider. It cannot diagnose which of several parts is missing.

From 1.1.1, every prompt tip also offers an optional eight-part self-check. It works after a local tip, an uncertain answer or a provider suggestion. Opening it and returning to the draft cost nothing and send nothing. A request blocked as assessed work receives neither the checklist nor a hint. This fallback does not change the classifier. Review the [Marketing trial](2026-12-31%20-%20Router%20Research%20and%20Validation.md) before considering activation.

### Lesson navigation

For lesson launches only, append `#returnTo=` and `encodeURIComponent(pathname)` to the static Router URL. For example, `/tools/ai-task-router/index.html#returnTo=/learn/work/marketing/first-prompts`. Use the pathname alone. Keep the base URL in analytics and retain the existing new-tab and referrer protections. The free app reads the fragment in memory and shows “Back to your lesson” only for an exact known path. No tasks, account details, queries, external links or arbitrary destinations. The previous static build ignores this fragment.

The website chooses the next permitted unfinished lesson. Supply `nextLesson={{ title: "Reviewing outputs", path: "/learn/work/marketing/reviewing-outputs" }}` to show a local link, or display it separately. Omit it when unavailable. The Guide has no progression API. Client, schema and model builder refuse `kind: "next"`. Use an approved lesson path for `returnPath` and any resource link. See `src/guide/lessonPath.ts` for the exact route list. Keep it aligned with the website catalog. The site controls access and the approved hints within each lesson.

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

Use `getCurrentUser()` and existing course checks including `hasTrackAccess` for known track IDs. Verify lesson membership in the server catalog, including Board and legacy rights. A free preview, a checkout redirect or a selected track does not prove paid access. Without lesson context require at least one verified qualifying grant and return general guidance only. Deny unknown IDs, invalid combinations, independently known assessed-only resources and inaccessible tracks, including other tracks owned by a different person. Recheck revocation and refund handling, including assigned seats and old metadata, on the integrated host. Fail closed if eligibility cannot be established.

## One explicit request

`POST /api/ai-guide/v1/check` over HTTPS on the same origin. Send the website's session cookie via `credentials: "same-origin"`, `Content-Type: application/json`, `Idempotency-Key: <fresh UUID v4>`, no referrer, no redirect, no cache. The site checks exact origin and its normal CSRF controls, refuses cross-site credentialed access and enforces a streamed 4096-byte body cap before parsing. One request per click, no background submission. v1 uses strict objects throughout. Reject extra or ambiguous fields.

| Field | Type and rule |
|---|---|
| version | Required integer 1. |
| kind | Required `choose`, `prompt`, `safety` or `stuck`. |
| consent | Required literal true for this exact check after disclosure and preview. Changing text, purpose or context invalidates it. |
| sensitivity | Required literal `public`. All other material stays local. |
| description | Required single short, learner-selected public summary. After trimming, 1–1,200 UTF-16 code units for `prompt` and 1–600 for all others. The 4,096-byte HTTP limit still applies. Never prefill course answers or attach documents. For prompt checks use a fictional or redacted practice example. |
| context | Optional strict object containing both `track` and `lesson`, each a lower-case ASCII slug up to 80 characters. Website only. Omit for standalone checks. |

The site validates `guideRequest` and applies the same exclusions as the browser before any call. Never trust consent or sensitivity flags alone. Only the public description is in provider state. Prepared matching adds approved question lines to the criteria. Do not send course IDs, progress, other lesson text, answers, documents, learner identity, inventory, stored records or URLs. The website keeps the authorized lesson/resource map local to its own UI. A response can select only a predetermined learning action. Lesson lookup, progression and gating are deterministic. Never let learner input or model output select a link or override a restriction.

### Privacy rule approved by Adam on December 30

Only send a public example after the learner reviews it and opts in for this click. Everyday terms such as employee, hire, salary, bank, phone, address or medical can describe a harmless task. Keep suspected contact information, identifiers, private records, pay or health details, credentials and consequential decisions local. Block requests to perform assessed work on the device and at the server boundary. The screen normalizes text for checks, never for disclosure. It can miss details and can reject safe examples. On December 31 Adam agreed that the website omits the form at assessed steps, including “Check what comes back”. The endpoint receives no trusted step state. A course and lesson alone cannot identify the active step. Never trust a client claim about it. Both the browser and server reject detected requests for assessment answers. Responses contain approved labels or lesson answer ids and, for tool choice, two booleans. It cannot supply a written solution. Review authored hints for answer leakage. The host may also deny lessons without approved hints. This is a separate course rule, not proof of the current step.

Keep the text and response out of persistent browser storage, request capture, error output and analytics. The host discloses about 40 days of usage records covering account ID, time, kind, course, outcome (whether answered), cost and a hashed one-time key for duplicate prevention. Daily totals without account IDs last 13 months. Neither record includes the text, the returned label or the rendered hint. TypeSafe may retain submitted text and may process it outside Canada. Confirm actual retention and deletion on the website before rollout. The Guide does not automatically save a plan. Separate explicit local saves in the free Router remain available.

## Example exchange with fictional data

Request header `Idempotency-Key: 13ca4072-1e6a-4bb0-96ef-a5ae856bc391`

```json
{"version":1,"kind":"choose","description":"Compare two imaginary suppliers for a school garden.","consent":true,"sensitivity":"public"}
```

HTTP 200

```json
{"version":1,"kind":"choose","status":"ok","label":"analysis","current":false,"citations":false}
```

Mock protocol example only. A fictional prompt in Marketing would receive 403 before reservation under the current pilot. The following 200 illustrates the schema for an isolated test with that kind allowed.

```json
{"version":1,"kind":"prompt","description":"Write an update for the fictional Cedar Fair.","context":{"track":"work-marketing","lesson":"first-prompts"},"consent":true,"sensitivity":"public"}
```

HTTP 200

```json
{"version":1,"kind":"prompt","status":"ok","label":"audience"}
```

## Response and model boundary

All JSON responses use `Cache-Control: private, no-store`. In label mode successful decisions have exactly `version: 1`, matching `kind`, `status: "ok"`, and one allowed `label`. Only choose includes the two required evidence booleans. No generated prose, URLs, confidence claims or hidden instructions.

| Kind | Allowed labels and interpretation |
|---|---|
| choose | writing, synthesis, planning, analysis, coding, research, review, slides, table, prompt. Merge current and citations conservatively with local evidence needs. Local tool inventory, budget and permission gates still decide. |
| prompt | goal, audience, context, format, constraints, verification. Identify one improvement and ask the learner to supply it. |
| safety | privacy, authorization, stakes, verification. Give a caution, never clearance. Sensitive content and high-risk use stay local before classification. |
| stuck | terminology, example, first_step, verification. Offer a hint or an approved resource for that learner. |

For uncertain or unsupported input return HTTP 200 `{"version":1,"kind":"prompt","status":"unclear"}`. The pinned `jev-1.16.0` request uses one Choice and, for choose only, two evidence questions. There is no `fits` question or veto. In label mode only accept a valid top choice with probability ≥0.72 and confidence ≥0.55. Ties, low scores or explicit unclear abstain. Evidence flags require ≥0.8. These are starting heuristics, not measured reliability guarantees. They do not authorize data transfer, grant access, grade answers or clear risk. Provider output is untrusted. Reject malformed responses and mismatched kinds. Use local help instead of retries.

## Failures and limits

Errors contain only `version` and `error`. For example HTTP 429 with header `Retry-After: 120` and body `{"version":1,"error":"limit"}`. Retry-After is a positive number of seconds. Do not disclose other learners, quotas, grant records or provider diagnostics.

| HTTP | Error | Website and client behavior |
|---|---|---|
| 400, 413, 415, 422 | invalid | Malformed, oversize, wrong type, wrong version or blocked input. No provider request. |
| 401 | session | No verified session. Show free route, allow normal sign-in on the website. |
| 403 | forbidden | No valid grant, unsafe origin or scope mismatch. Never use the old unguarded endpoint. |
| 409 | duplicate | One in-flight check per user. Reject repeated key or concurrent submission without another charge. |
| 429 | limit | Per-user or global cap. Give Retry-After and local guidance. |
| 502, 503, 504 | unavailable | Provider failure, disabled feature, budget store unavailable or timeout. Use local fallback. |

Server times out by 3.5 seconds for the provider. Browser stops at 4.5 seconds. No retries or queued offline sends. Reserve usage atomically before calling, reconcile against input tokens, keep unknown outcomes reserved and never store prompt bodies or answers in logs, analytics or traces. Use a per-user idempotency marker with a limited lifetime. Clear the draft consent after every check. Cancel stale responses. V1 clients ignore unknown response variants safely. Use a new path and schema version for incompatible changes. Keep a server kill switch independent of the website and Router rollbacks.

## Integration tests that Claude must run

1. Exercise each row of the grant table with real session verification in a non-production test environment and fake provider. Test valid, expired, revoked, refunded, pending claim, cross-track, nonexistent lesson, preview and known denied contexts. Verify there is no form at assessed steps, and direct answer requests fail the shared server validator without a reservation. Check provider call counts, including a stale open tab after revocation.
2. Reject absent/false consent, unexpected keys, forged identity or authorization flags, unsafe origin, large and chunked bodies, private data and attachment attempts. Verify no sensitive body in logs, URLs or telemetry. Check real session cookies never reach TypeSafe.
3. Race two tabs on the last credit and repeat a key. Check per-day reset, global stop, provider 429, timeout, malformed output, no automatic retry and zero charge on preflight rejection.
4. In isolated compatibility tests mock all four kinds. In staging enforce the narrower pilot list. Exercise site-only progression, uncertainty, fallback, offline use and interrupted navigation. Test keyboard, mobile wrapping, screen-reader status, return-to-course links and no assessment answers. Re-run the free website baseline independently. The Router tests do not prove website enforcement.
5. Confirm the 862-character lesson example fits in prompt mode. Cover both limits and one character over. Verify that a submitted next-lesson request is refused before charging. Test the free app fragment with a real lesson and hostile destinations.
6. Keep the fictional evaluation sets, pass marks and separate count of local blocks. Compare with the free classifier at the same revision. Report ties. Do not assert an improvement from label agreement alone.
7. Check that the initial kind and approved hint belong to the active lesson. Exercise a blank hint, an unavailable check, a late reply after a lesson change and an inaccessible resource. Verify per-click disclosure, consent reset, prompt editing and no stored text. Maintain an independently working free Router.
8. Confirm that a paid user with an otherwise valid prompt request gets 403, no provider call and no reservation. Try a disabled course and missing context during a course-limited pilot. Simulate revocation during a request and a scope change after consent. Verify the default prompt flow makes zero requests, handles placeholders and preserves the rest of a multiline draft.

9. With prepared matching, test all three results, an old client, lesson changes, duplicate ids, invalid options, unknown ids and denied contexts. Verify there is no answer text in provider input, that the reservation includes all question lines and that opening a suggestion spends nothing.

See [the Guide evaluation and rollout notes](2026-12-30%20-%20Guide%20Evaluation.md). Relevant references include [Supabase getUser](https://supabase.com/docs/reference/javascript/auth-getuser), [OWASP authorization checks](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), and TypeSafe's [Choice](https://docs.typesafe.ai/primitives/choice), [Noul](https://docs.typesafe.ai/primitives/noul) and [confidence](https://docs.typesafe.ai/confidence) guidance.
