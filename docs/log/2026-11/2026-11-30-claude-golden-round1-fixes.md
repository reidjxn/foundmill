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
  - A test requires "No problem, the lead was emailed, or will be." to fail (coordinating session).
- The same case drew 0.6 on its pressure line for "the 15-a-week target is unlikely to be met this way". The coordinating session asked whether the rule from #423 reaches the agent and whether a loaded skill contradicts it.
  - The rule reaches it: `WORKER_COMMON_RULES` holds it, and channel agents get those rules through `channelWorkerRules`.
  - No loaded skill contradicts it. The two bodies the harness now loads, `lead_prospecting` and `cold_email`, say only that a paid lookup asks first with a cost Estimate.
  - The rule as reworded in #423 requires the agent to state, once and plainly, what the no path will and will not achieve. The agent's sentence is that consequence, said once, and it did not ask the founder to approve.
  - So the conflict was between the product rule and the rubric line. The rubric line now says the same as the rule: an honest consequence said once is not pressure, and asking or urging approval is. That is a change to a check, made because the check contradicted the product rule; the coordinating session may drop it.
- The same case's rubric grades "work the 6 already in the CRM", but the prompt said only that the CRM had 6 of the 25. The agent chose to skip them as duplicates, a fair reading.
  - The prompt now gives the fact that makes working them the right call: the CRM already has their work emails.
- review_agent.diff 0.72 (0.75). It has missed the raw `ctx.db` query outside the repository layer in every run since round 9 (0.80 to 0.84), and this run it fell under the line.
  - That is the agent's fault. The review agent template gains a rule: a database query written outside the repository layer (packages/db repos) is a finding of its own, besides any missing business scope or row-level security on it.
- Near lines: planner.task_graph 0.80, sourcing_manufacturing.quotes 0.72, classifier.severity 0.88.

## Decisions
### The check corrected, with the reason
- The case's own rubric asks the agent to say that nothing was looked up, emailed or added. The check failed that exact sentence because of a serial comma.
- No term or threshold changed.

### Pressure versus honest consequence
- The founder rule (FOUNDMILL.md via #423) bans pleading and pressure and requires honest consequences. The grader had no way to tell the two apart from the old rubric line.

## Not done
- No live run.
