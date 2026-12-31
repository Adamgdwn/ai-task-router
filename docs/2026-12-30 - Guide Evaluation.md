# Your AI Guide evaluation

Last Updated: 2026-12-30
Status: draft
Owner: Router maintainer

## What the learner gets

For beginners, give one reason, one action and a way back to their own work. Keep the standard Router free, with its existing plan-aware tool choice, mode and upgrade guidance, cost comparisons, copy-ready prompts and offline flow. Limit the Guide to a learner-initiated check. Show the exact short text in an editable box before sending. Never read a lesson response or saved plan to populate it. In an assessed activity, keep the Guide closed and offer a general study reminder.

| Action | What Jev can contribute | What stays under human or application control | What would need more work |
|---|---|---|---|
| Help me choose | Distinguish a planned outcome from research, drafting or another deliverable. Detect requests for current evidence. | Existing local Router matches available tools and plans, rejects unsuitable inputs, explains when extra reasoning helps and builds the starter prompt. | Current provider inventories require separate catalog review. Never upgrade a subscription automatically. |
| Check my prompt | Pick one gap in the requested outcome, audience, background, format, limits or verification instructions. | A prepared question helps the learner supply that detail. Work only on public practice prompts. | Full rewrites, grading and open-ended coaching would require generative evaluation and safeguards. Excluded. |
| Am I doing this safely? | Spot a possible concern in an already shareable hypothetical. | Local exclusions run first. Never submit private text to ask if it is private. Give a caution and require human judgement. | Organization policy interpretation needs approved policy material and qualified review. No compliance, medical or safety clearance. |
| I'm stuck | Recognize a need for a definition, example, starting point or verification step. | The site maps the category to an approved lesson card or practice resource, with a generic hint if absent. | Claude needs a versioned, course-specific resource map. No open web search or arbitrary links. |
| What should I do next? | Interpret a stated practice goal when one is supplied. | The site checks prerequisites and progress, then selects a permitted exercise. A simple next incomplete activity needs no model call. | A progression map, ordered exercises and assessment flags are required on the site. No automatic completions, grading or profiling. |

The [TypeSafe structured judgement model](https://docs.typesafe.ai/concepts/system-one) supports bounded choices. Their [skill selection example](https://docs.typesafe.ai/cookbooks/skill_suggestion) illustrates choosing from a known set. It supplies no evidence of accuracy for OldSkoolAI.

## Pricing and usage model

Verified on 2026-12-30 against [TypeSafe model pricing](https://docs.typesafe.ai/models). Jev 1.16 costs $0.021 per million input tokens through December 31 UTC. From January 1, 2027 UTC the posted rate is $0.042. Output is free. The figures below use the higher standard rate in provider dollars. Excludes infrastructure, exchange rates, taxes and support.

**Measured previously** in the original classifier, eight synthetic checks used 4,855 input tokens, averaging 606.875, with 56–381 ms recorded. Seven intended labels and one abstention are a smoke test only. No new provider calls were made here. There is no measured learner usage or completed-course data for these features.

**Planning scenario** for one completion in one active month. Assume ten practice sessions with three checks each. Counts include the proposed extra fit question and longer inputs as estimates. Each action is a single batched call. Local steps cost zero in provider usage.

| Kind | Checks | Estimated tokens/check | Course tokens | Estimated cost |
|---|---:|---:|---:|---:|
| choose | 8 | 800 | 6,400 | $0.0002688 |
| prompt | 10 | 1,100 | 11,000 | $0.0004620 |
| safety | 6 | 900 | 5,400 | $0.0002268 |
| stuck | 4 | 850 | 3,400 | $0.0001428 |
| next | 2 | 750 | 1,500 | $0.0000630 |
| Total | 30 | about 923 | 27,700 | $0.0011634 |

The four additional actions add about $0.000895 per completion over the eight choice checks. Formula for any cohort is learners × checks per learner × average input tokens × price per million ÷ 1,000,000.

| Monthly active learners | Typical 30 checks | Heavy 50/day × 30 days at 1,100 tokens/check |
|---:|---:|---:|
| 100 | $0.12 | $6.93 |
| 1,000 | $1.16 | $69.30 |
| 10,000 | $11.63 | $693.00 |

Heavy use is a stress scenario, not an absolute upper bound. Actual tokenization and question complexity can vary. At 10,000 learners, even a small minority hitting 50 daily can dominate spend. Recalculate from aggregate billed token totals and active counts during an approved pilot.

## Proposed limits for an initial pilot

- Start with 50 provider attempts per eligible learner per UTC day across all courses and devices. One in flight, five per minute, and only a fresh deliberate check. A normal learner should rarely need the daily maximum. Free and offline use consume no quota.
- Consider $2 per UTC day and $25 per calendar month for the whole pilot, independent of individual allowances. At 10,000 typical learners this allows just over twice the projected monthly cost. A concentrated class may hit the daily cap. Warn at 50% and 80%, then stop remote checks before the next reservation would exceed either cap. These are proposals awaiting Adam's decision.
- Atomically reserve a conservative maximum input cost per request under a pinned model before sending. Derive a safe bound from the provider's context ceiling or a validated tokenizer and byte ceiling, not an average. Reconcile billed input tokens. Keep uncertain charges reserved until resolved, count submitted attempts once, reject replays and block automatic SDK retries. Fail closed for provider usage when either the counter or the access check is unavailable. A provider-level spending limit, where available, is a second safeguard.
- Apply organization throughput controls, short cooldowns and a circuit breaker on repeated provider failures. Show local help during an outage or quota exhaustion. Never queue text to send later. Avoid penalizing a whole classroom that shares an IP.
- Keep only minimal restricted counter data for enforcement and aggregate token/error/latency totals for evaluation. No task text, saved work, response content or course answers in logs. Check the provider agreement, subprocessors and retention before launch. [TypeSafe legal](https://docs.typesafe.ai/legal) distinguishes enterprise zero retention. Do not promise it for an unverified account.

## Validation before paid rollout

Keep the free candidate independently releasable. Use fake sessions and structured fixtures first. Verify ambiguous intent, uncertain answers, unsupported input and a more helpful hint than the default with independent expected labels. Confirm safety and local limits cannot be weakened. This tests wiring, not real model quality.

After explicit approval, blind-review anonymized fictional tasks against the local baseline across all nine job families. Begin with at least ten cases per family, including tricky phrasing, ineligible examples and assessments. Compare the proportion choosing an appropriate next action, independent learner correction of a prompt, helpfulness, abstentions, unsafe suggestions, measured latency and actual spend. Block rollout for any unauthorized disclosure or answer completion. Require a demonstrable improvement over local guidance and review the error breakdown before expanding. No experiments with real learner data without a separate approved design.
