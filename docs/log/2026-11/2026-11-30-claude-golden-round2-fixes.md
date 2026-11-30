---
date: 2026-11-30
branch: claude/golden-round2-fixes
title: Golden round 2 - the SEO agent says search data is not connected, in those words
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
- Near lines: distribution_strategist.recommend 0.80 (one "why" ran to four sentences), channel_paid_ads.kill_switch 0.72 (an uncited read_positioning, and "a pause was requested" overstated).

## Decisions
### Template, not shared rules
- Only the SEO template connects search tools on the founder's key, so the rule lives there.

## Not done
- No live run.
