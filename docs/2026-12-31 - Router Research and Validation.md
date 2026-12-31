# How the Router can help someone make a better choice

Last Updated: 2026-12-31T13:35:55-06:00
Status: reviewed
Owner: Router maintainer
Scope: Design evidence and tests for Guide 1.1.1 and the companion free Router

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

Keep paid Marketing assistance off pending an independent evaluation and review of both missed criteria. The 1.1.1 UI adds the full local checklist when any suggestion falls short. That change makes recovery possible without another call. It cannot improve provider accuracy. No second trial was run.

## Pilot design for the website team

Before comparing, have someone outside the tuning session write and label fresh examples, with at least ten per work area. Include unclear tasks, private details, inappropriate decisions and assessed-answer requests. Check for unauthorized transmissions first. Score correct first actions and abstentions separately. Count appropriate refusals and false alarms. Compare the same rolling version of the free Router on every evaluation.

For an approved pilot, use two matched fictional practice tasks. Alternate whether learners see the checklist or one suggested improvement first. Use a different independent exercise afterwards. Measure whether the missing element was supplied, whether a planted error was spotted and time to the first useful action. Record only approved aggregate outcomes. Do not log drafts or answers. No learner experiment, production enablement or analytics change is part of this build.
