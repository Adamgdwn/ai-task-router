# How the Router can help someone make a better choice

Last Updated: 2026-12-31T13:58:53-06:00
Status: reviewed
Owner: Router maintainer
Scope: Design evidence and tests for Guide 1.2.0, prior comparisons and the companion free Router

## Decision

Keep the recommended tool, a visible choice of alternatives and one copyable prompt. Put the reason for using a stronger mode and the estimated cost near that choice. Let a learner improve one thing at a time. Keep personal drafts, available tools and lesson materials out of provider requests. Preserve the colours, illustration and local workflow.

## What the evidence supports

These products solve different parts of the problem. There is no comparable public league table for the complete learner experience. Product documentation describes behaviour. Outcome studies answer narrower questions.

| Evidence checked December 31 | Product decision |
|---|---|
| [OpenRouter’s Jev Router](https://openrouter.ai/docs/guides/routing/routers/jev-router) accounts for likely benefit, cost preference and reasoning effort. [GitHub Copilot](https://docs.github.com/en/copilot/concepts/models/overview) makes availability depend on the plan, interface and policy. | Keep the eligible inventory and privacy rules in control. Recommend one mode, explain when more reasoning helps and allow switching. Never silently purchase or run a tool. Our Guide uses TypeSafe’s classifier directly through the website. No OpenRouter connection was added. |
| [RouteLLM, published at ICLR 2025](https://arxiv.org/abs/2406.18665) reports more than a twofold cost reduction on some benchmarks at comparable response quality. The experiments routed actual inference between models. | Show a pay-per-use estimate beside the selected route. A monthly plan may cover it. The study’s cost result cannot be applied to our recommendations. Actual rework and task quality need separate measurement. |
| [Microsoft’s Copilot prompting guide](https://support.microsoft.com/en-us/microsoft-365-copilot/get-started-writing-prompts-in-microsoft-365-copilot) treats a clear objective as the starting point. Other details depend on the task. | Start with Job. Put eight optional prompts behind one expandable question. In the Guide suggest a single improvement in lesson vocabulary. Leave editing to the learner. |
| [Coursera Coach](https://blog.coursera.org/celebrating-10-million-genai-enrollments-on-ai-appreciation-day/) uses course material and reported 9.5% higher first-attempt quiz pass likelihood among users. This is a vendor comparison with possible selection effects. [Khan Academy](https://support.khanacademy.org/hc/en-us/articles/13860282793869-What-are-the-Community-Guidelines-for-Khanmigo) emphasizes independent work and checking sources. | Show an approved lesson hint immediately when available. Use a general tip if the label is uncertain. Never ask for an assessed response. |
| [Bastani et al., PNAS](https://pubmed.ncbi.nlm.nih.gov/40560616/) studied nearly 1,000 high-school maths students. Unguarded help hurt later unaided performance. Tutor safeguards mitigated the effect. Adult workplace learning needs its own evaluation. | Keep the Guide out of assessed steps. Route to hints, then measure whether learners improve on a different task without help. |
| [TypeSafe confidence](https://docs.typesafe.ai/confidence) is derived from the probability distribution. For a fixed Choice list the two thresholds do not give independent evidence. [Retention terms](https://docs.typesafe.ai/legal) distinguish enterprise zero retention. | Keep the evaluated thresholds and explicit unclear option. Never imply certainty or zero provider retention. Send only one reviewed public example after consent. |

## Reproducible comparison

From the Router root on Node 24 run `node scripts/check-guide-cases.mjs "<website checkout>"` with the fictional website sets from revision `dc4a3ca`. Supply a path to the extracted `policy.js` as the second argument to check a packaged screen. The script reads local files, reports counts and makes no provider calls. Compare the same cases and intended labels across revisions. Only clear, locally permitted choose cases count here.

| Fictional set | Old local first guess | Revised local first guess |
|---|---:|---:|
| Original set 1 | 9/20 | 19/20 |
| Original set 2 | 5/20 | 19/20 |
| HR | 3/4 | 4/4 |
| Marketing | 2/5 | 5/5 |

These are development examples. The rules were refined after reading misses. The comparison measures task category only. It cannot establish accuracy on new tasks, answer quality, subscription fit or learner improvement. Remaining misses concern an implied move plan and a request to find holes in a plan. Keep long-tail ambiguity in the next independent evaluation.

The free tool now gets all five clear Marketing choices on this set. The website’s requirement for Jev to beat the free choice cannot be met on those five, even with a perfect tie. Keep the original threshold and report that limit. Use a larger independent set with indirect requests to decide whether model selection adds enough value. Prioritize prompt practice and course hints in the pilot.

## Paid Marketing trial on December 31

Adam approved 26 fictional checks with a US$0.01 ceiling. The expected labels were committed at `3ce4b7f` before calling Jev. The 1.1.0 package from that revision was tested directly, without the website, learner accounts or course material. One serial pass, no retries. The [published price](https://docs.typesafe.ai/models) was US$0.021 per million input tokens until midnight UTC, then US$0.042. Output is free. The batch used 12,606 input tokens, an estimated US$0.000265 at the December price or US$0.000529 at the standard rate. No billing statement was inspected. Median round trip was 69 ms and the slowest took 398 ms.

| Kind | Correct among answers | Answered among clear | Correctly abstained on unclear |
|---|---:|---:|---:|
| Choose | 5/5 | 5/5 | 1/1 |
| Prompt | 3/4 | 4/6 | 1/1 |
| Safety | 5/5 | 5/5 | 1/1 |
| Stuck | 6/6 | 6/6 | 1/1 |
| All | 19/20 | 20/22 | 4/4 |

The held criteria apply separately per kind. Prompt accuracy was 75%, below 90%. Case 7 returned context where Reader was expected. Cases 8 and 11 abstained on clear Job and Limits examples. Leave those labels and test expectations unchanged. Coverage exceeded 60% and abstention exceeded 75% for every kind, with just one intentionally unclear case per kind. Choice tied the free Router, missing the separate requirement to beat it. These small samples do not establish learning gains.

Keep paid Marketing assistance off pending an independent evaluation and review of both missed criteria. The 1.1.1 UI adds the full local checklist when any suggestion falls short. That change makes recovery possible without another call. It cannot improve provider accuracy. The separate workday comparison below followed with a new budget.

## Nine work areas on December 31

Adam authorized up to 90 fictional examples with a separate US$0.01 cap. The second comparison used 88 serial requests to `jev-1.16.0` without retries. The new [81 cases](../src/tests/guide/cases-workday.json) span nine areas, each with three clear choices, four clear prompts and one unclear example of each kind. The cases, labels and thresholds were hashed before the first call. Seven previously seen Marketing prompts were counted separately. No learner text, production traffic, account or lesson data entered the trial.

For each prompt, one request contained the earlier and revised classification questions to compare them on the same example. Paired questions may influence one another. They also increase input tokens. The delivered v1 module contains only the revised label question for prompts and keeps them on device by default. The choice questions were unchanged. Read the [recorded labels and usage](../src/tests/guide/workday-results.json) with `npm test -- --maxWorkers=1 guidePractice` to verify counts offline. This does not rerun Jev.

| Fresh examples | Right on answered clear cases | Clear cases answered | Abstained on unclear |
|---|---:|---:|---:|
| Local task category before fixes | 18/27 | 27/27 | 0/9 |
| Jev task category | 27/27 | 27/27 | 9/9 |
| Earlier prompt question | 21/26 | 26/36 | 9/9 |
| Revised prompt question | 24/28 | 28/36 | 9/9 |

The initial category comparison favoured Jev over the free text classifier. It did not measure whether a particular model or subscription helped. The revised prompt question reached 85.7% accuracy among answers, below the 90% requirement. It met the 60% coverage and 75% abstention requirements. All four errors selected `context` in place of Reader twice, Limits once and Shape once. Both versions got 3 of 4 answers right on the separate Marketing replay, answered 4 of 6 clear prompts and abstained on the one unclear prompt. Neither safety nor stuck was retested with Jev in this round.

After inspecting those misses we added local recognition of indirect requests for review, sequencing, comparisons, summaries and current sources. On replay the free classifier matched 27/27 clear tasks. The free interface asked for clarification on the nine short topics before routing and let the learner continue. The underlying local classifier still defaults to writing. This is a regression check on seen examples. The cases were written and labelled in the same development session. A new independently labelled comparison is needed to establish incremental value. Keep prompt help local and the website feature off until the host controls and rollout decision are settled.

Measured input was 60,202 tokens. At [TypeSafe’s December rate](https://docs.typesafe.ai/models) of US$0.021 per million the estimate is US$0.001264, or US$0.002528 at US$0.042 per million. These are calculations from usage, not a provider invoice. Median elapsed time was 69 ms, the 95th percentile 130 ms and the slowest 228 ms. The site, authentication and database were outside this timing. No remaining budget carries over.

## Pilot design for the website team

Before comparing, have someone outside the tuning session write and label fresh examples, with at least ten per work area. Include unclear tasks, private details, inappropriate decisions and assessed-answer requests. Check for unauthorized transmissions first. Score correct first actions and abstentions separately. Count appropriate refusals and false alarms. Compare the same rolling version of the free Router on every evaluation.

For an approved pilot, use two matched fictional practice tasks. Alternate whether learners see the checklist or one suggested improvement first. Use a different independent exercise afterwards. Measure whether the missing element was supplied, whether a planted error was spotted and time to the first useful action. Record only approved aggregate outcomes. Do not log drafts or answers. No learner experiment, production enablement or analytics change is part of this build.
