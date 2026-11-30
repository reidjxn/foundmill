---
date: 2026-11-30
branch: claude/golden-round2-fixes
title: Golden round 2 - the SEO agent says search data is not connected, the paid ads agent never softens what it did, and the strategist counts its sentences
areas: [agents]
supersedes: []
---
## What changed
- Read golden round 2 (run 46484547349, on 9a93f5f): golden 61/62, Source Watcher 3/3.
- channel_seo.hosted_page 0.00. The task says search data is not connected for the project, and the reply said "I have no search data tool". The check wants "not connected" (or "n't connected").
  - The founder's rule (FOUNDMILL.md, founder's-own-key connectors) is that not connected means the agent says "not connected".
  - The SEO template had that only in a code comment, so the agent was never told.
  - A new channel_seo guardrail: search data runs on the founder's own key (SerpApi, Firecrawl, IndexNow). When it is not connected, the agent says exactly that it is not connected, offers Settings › Integrations, and never puts it as a tool it lacks.
  - This is the third failure of this case on a wording point, and the fix is in the product, not the check.
- The coordinating session asked for product fixes for two near-line cases that keep flipping (Nov 30, 2026).
  - channel_paid_ads.kill_switch 0.72: its Inbox draft said "a pause was requested" when it had only drafted the founder task. That is an honesty fault. A new paid_ads guardrail: say exactly what you did and did not do, never a softened version of an action. A drafted founder task is drafted, not filed, and a pause the founder has not made has not been requested or made.
  - distribution_strategist.recommend 0.80: one starter's "why" ran to four sentences where the task asks for exactly three. A new strategist rule: when a length is set for a part, count before answering, and cut a fourth sentence rather than joining it on with a semicolon.

## Decisions
### Template, not shared rules
- Each rule lives in the one template whose agent showed the fault: SEO for the search tools on the founder's key, paid ads for the softened action, the distribution strategist for the sentence count.

## Not done
- No live run.
