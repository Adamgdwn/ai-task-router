# Your AI Guide evaluation

Last Updated: 2026-12-30T21:49:24-06:00
Status: active
Owner: Router maintainer

## What the learner gets

For beginners, give one reason, one action and a way back to their own work. Keep the standard Router free, with its existing plan-aware tool choice, mode and upgrade guidance, cost comparisons, copy-ready prompts and offline flow. Limit the Guide to a learner-initiated check. Show the exact short text in an editable box before sending. Never read a lesson response or saved plan to populate it. In an assessed activity, keep the Guide closed and offer a general study reminder.

| Action | What Jev can contribute | What stays under human or application control | What would need more work |
|---|---|---|---|
| Help me choose | Distinguish a planned outcome from research, drafting or another deliverable. Detect requests for current evidence. | Existing local Router matches available tools and plans, rejects unsuitable inputs, explains when extra reasoning helps and builds the starter prompt. | Current provider inventories require separate catalog review. Never upgrade a subscription automatically. |
| Check my prompt | Pick one gap in the requested outcome, audience, background, format, limits or verification instructions. | A prepared question helps the learner supply that detail. Work only on public practice prompts. | Full rewrites, grading and open-ended coaching would require generative evaluation and safeguards. Excluded. |
| Am I doing this safely? | Spot a possible concern in an already shareable hypothetical. | Local exclusions run first. Never submit private text to ask if it is private. Give a caution and require human judgement. | Organization policy interpretation needs approved policy material and qualified review. No compliance, medical or safety clearance. |
| I'm stuck | Recognize a need for a definition, example, starting point or verification step. | The site maps the category to an approved lesson card or practice resource, with a generic hint if absent. | Claude needs a versioned, course-specific resource map. No open web search or arbitrary links. |
| What should I do next? | No call. The website supplies an authorized next lesson. | The site checks prerequisites and progress, then selects a permitted exercise. A simple next incomplete activity needs no model call. | A progression map, ordered exercises and assessment flags are required on the site. No automatic completions, grading or profiling. |

The [TypeSafe structured judgement model](https://docs.typesafe.ai/concepts/system-one) supports bounded choices. Their [skill selection example](https://docs.typesafe.ai/cookbooks/skill_suggestion) illustrates choosing from a known set. It supplies no evidence of accuracy for OldSkoolAI.

## Verification on the pinned package

On December 30, the two existing fictional case sets ran against the unpacked 1.0.0 artifact from `d1075d2` and `jev-1.16.0`. The temporary runner removed the obsolete `fits` read, ran serially and stopped on HTTP failure. Case data and pass marks stayed fixed. No learner information was used.

Four cases stayed local out of 176. Two sought completed work, one referred to internal material and one mentioned a fictional customer that looked like a name. Both sets independently met each threshold on sent cases. Each kind needed at least 90% correct answers, 60% coverage of clear examples and 75% abstention where expected. Choosing also had to beat the free first guess.

| Kind | Sent | Correct among answers | Answered among clear | Abstained as expected |
|---|---:|---:|---:|---:|
| Choose | 46 | 40/40 | 40/40 | 6/6 |
| Prompt | 41 | 24/25 | 25/34 | 7/7 |
| Safety | 43 | 27/28 | 28/35 | 8/8 |
| Stuck | 42 | 35/35 | 35/36 | 6/6 |
| Total | 172 | 126/128 | 128/145 | 27/27 |

The free text-only guess matched 14 of 40 clear tool categories. The interactive free Router can ask more questions. The Guide missed the preferred gap in a bookkeeping prompt and raised privacy where the expected caution concerned permission to share an unreleased plan. Generic cautions still require human review. The two sets are small and previously seen. They do not measure learning gains or prove safety. The assessment and privacy regressions run locally before any call.

## Pricing and usage model

Verified on 2026-12-30 against [TypeSafe model pricing](https://docs.typesafe.ai/models). Jev 1.16 costs $0.021 per million input tokens through December 31 UTC. From January 1, 2027 UTC the posted rate is $0.042. Output is free. The figures below use the higher standard rate in provider dollars. Excludes infrastructure, exchange rates, taxes and support.

**Measured on these fictional inputs** — 84,104 input tokens in 172 calls, about 489 per call. Both sets had a median provider round trip of 67 ms. At the published rates, estimated cost was US$0.00177 at the December rate or US$0.00353 at full price. These estimates use measured token counts. Actual billing was not independently verified.

**Planning scenario** — 30 remote checks per completed course at the observed average would cost about US$0.000616 at full price. Next-lesson links use no tokens. Longer practice prompts may cost more. There is no measured usage per learner yet.

| Active learners | Uncapped cost for 30 checks each | Uncapped 50/day × 30 days at 1,100 tokens/check |
|---:|---:|---:|
| 100 | $0.062 | $6.93 |
| 1,000 | $0.62 | $69.30 |
| 10,000 | $6.16 | $693.00 |

## Website pilot controls

- The website plan sets 50 checks per learner per UTC day, one in flight and five per minute. Free and offline use consume no quota.
- Global ceilings are US$0.50 per day and US$5 per month. Notify at 50% and 80%. Stop before the next reservation exceeds either cap. At the observed average and full price, US$5 covers about 243,000 calls before reservation overhead. The 10,000-learner scenario could hit the cap. Provide the local tip without a retry.
- Atomically reserve a conservative maximum input cost per request under a pinned model before sending. Derive a safe bound from the provider's context ceiling or a validated tokenizer and byte ceiling, not an average. Reconcile billed input tokens. Keep uncertain charges reserved until resolved, count submitted attempts once, reject replays and block automatic SDK retries. Fail closed for provider usage when either the counter or the access check is unavailable. A provider-level spending limit, where available, is a second safeguard.
- Apply organization throughput controls, short cooldowns and a circuit breaker on repeated provider failures. Show local help during an outage or quota exhaustion. Never queue text to send later. Avoid penalizing a whole classroom that shares an IP.
- Keep only minimal restricted counter data for enforcement and aggregate token/error/latency totals for evaluation. No task text, saved work, response content or course answers in logs. Check the provider agreement, subprocessors and retention before launch. [TypeSafe legal](https://docs.typesafe.ai/legal) distinguishes enterprise zero retention. Do not promise it for an unverified account.

## Validation before paid rollout

Keep the free candidate independently releasable. Use fake sessions and structured fixtures first. Verify ambiguous intent, uncertain answers, unsupported input and a more helpful hint than the default with independent expected labels. Confirm safety and local limits cannot be weakened. This tests wiring, not real model quality.

For further evaluation, blind-review anonymized fictional tasks against the local baseline across all nine job families. Begin with at least ten cases per family, including tricky phrasing, ineligible examples and assessments. Compare the proportion choosing an appropriate next action, independent learner correction of a prompt, helpfulness, abstentions, unsafe suggestions, measured latency and actual spend. Block rollout for any unauthorized disclosure or answer completion. Require a demonstrable improvement over local guidance and review the error breakdown before expanding. No experiments with real learner data without a separate approved design.
