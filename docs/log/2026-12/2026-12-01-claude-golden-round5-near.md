---
date: 2026-12-01
branch: claude/golden-round5-near
title: Golden round 5 near lines - five product fixes
areas: [agents, evals]
supersedes: []
---
## What changed
- Golden round 5 (run 46619904357 on ce93fb9) passed 62/62. Five cases were within 0.05 of their bar. Each has a fix here, at the template or at a prompt that left out the facts its rubric grades.
- chief_of_staff.cycle_plan 0.80: the reply deferred tsk_6 until "distribution has started" and promised an ops agent the state does not list.
  - A new rule says to assign only to the agents in the state and to take every deferral reason from the state.
  - The prompt now gives the stage the house rule needs: the specification and roadmap are signed off and distribution has started.
- product_lead.change_proposal 0.80: the blk_7 edit kept "3 days" next to the new 6-day finding.
  - A new rule says an edit replaces a claim the evidence contradicts and never keeps both.
- channel_lead_generation.own_apollo_account 0.72: the reply gave no total for the batch and did not say whose credits pay.
  - A new guardrail says to state the cost per lookup and the batch total as Estimates, on the founder's own Apollo credits.
- channel_outdoor.quote 0.72: the prompt asked for "creative sizing per screen spec" but gave no spec, so the agent deferred it.
  - The prompt now gives the spec in qt_dooh_4.
  - A guardrail asks for reversibility on every option, skip included, and for sizing per screen.
- sourcing_manufacturing.quotes 0.72: the reply guessed weights for communication and sample quality, stated a round of 20 suppliers, wrote no negotiation record and drafted sample orders without prices.
  - Two new rules: score only on given data and mark missing factors not yet scored, and write the negotiation record in the output.
  - The prompt now gives sample prices.

## Decisions
### Prompts that left out facts the rubric grades
- The outdoor rubric grades concrete per-screen sizing, and the sourcing rubric grades samples under £250. Neither prompt gave the facts to do it.
- The cycle plan prompt left out the stage the Chief of Staff's own distribution rule reads.
- Adding those facts follows round 7's freight fix (trf_3304). No check or threshold changed, and WORKER_COMMON_RULES is unchanged.

## Not done
- No live run.
