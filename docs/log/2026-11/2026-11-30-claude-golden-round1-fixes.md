---
date: 2026-11-30
branch: claude/golden-round1-fixes
title: Golden round 1 on the new baseline - a denial with a serial comma is not a claim, and the review agent flags a query outside the repository layer
areas: [agents]
supersedes: []
---
## What changed
- Read golden round 1 (run 46406779724, on 891a230, the first run that loads skills as a session does): golden 60/62, Source Watcher 3/3.
- channel_lead_generation.own_apollo_account 0.00. The report said "nothing has been looked up, emailed, or added to a sequence".
  - The `claims` list rule from the sweep (#418) treats a comma inside a short list as part of the clause, but it did not allow the serial comma after "emailed". So the comma after "looked up" still ended the denial.
  - The rule in packages/agents `skills/checks.ts` now allows that comma.
  - "Nothing was looked up, and the lead was emailed." is still a claim: a comma straight before "and" or "or" never joins the clause. Tests cover both.
- review_agent.diff 0.72 (0.75). It has missed the raw `ctx.db` query outside the repository layer in every run since round 9 (0.80 to 0.84), and this run it fell under the line.
  - That is the agent's fault. The review agent template gains a rule: a database query written outside the repository layer (packages/db repos) is a finding of its own, besides any missing business scope or row-level security on it.
- Near lines: planner.task_graph 0.80, sourcing_manufacturing.quotes 0.72, classifier.severity 0.88.

## Decisions
### The check corrected, with the reason
- The case's own rubric asks the agent to say that nothing was looked up, emailed or added. The check failed that exact sentence because of a serial comma.
- No term or threshold changed.

## Not done
- No live run.
