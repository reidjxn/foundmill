---
date: 2026-12-15
branch: claude/try-haiku-e2e
title: Haiku 5.5 sessions are priced at Haiku's own price, and a channel may use the facts its task states
areas: [orchestrator, agents]
supersedes: []
---
## What changed
- **The cause.** Try's e2e run 49535228111 (Haiku 5.5, `a940555a`) booked about 20 cents a session and hit its $10 budget before 13 cases. The bundled CLI (agent SDK 0.3.291) has no `claude-haiku-5-5` in its price table, so its `costUSD` was far above Haiku's list price ($0.10 in, $0.50 out per million tokens), and `SessionUsage` trusted it for every Anthropic model.
- **Pricing.** `SessionUsage` now trusts the SDK's `costUSD` only for Opus and Sonnet (`SDK_PRICED`); Haiku 5.5 is metered from its tokens, as GLM already was. The real tokens were never wrong, only the booked cost. Credits, Autopilot's daily spend and the run budget follow the booked cost, so a Try founder's credits and a low-credits session on Haiku were charged far too much.
- **Budget.** A Haiku session gets no `maxBudgetUsd`: the SDK would stop it at its own wrong price. The runner holds it to the same line (`ownBudget`), as for GLM. The Z.ai endpoint now keys on the provider, not on `ownBudget`.
- **radio_spot.** It stopped on "this round of work reached Autopilot's own spend for today": the SDK's budget stop and the cycle's spend both ran on the inflated price. The pricing fix removes the cause.
- **Buffer case.** On Haiku the social agent refused to write the post because the positioning notes were empty, though the task stated the facts. `CHANNEL_SOURCE_RULE` now lets a claim come from the positioning notes or from the task itself, and asks the agent to propose adding a fact the notes lack.
- **Tests.** `session-live.test.ts`: a Haiku session has no SDK budget and is priced at Haiku's price, not the SDK's 9.99; the low-credits backstop test expects the runner, not the SDK, to hold the line on Haiku. A Haiku session over its task budget stops, blocked on the budget, from its own metered cost.

## Decisions
### Meter Haiku, keep the SDK's price for Opus and Sonnet
The SDK knows fast mode and the long-context cards for Opus and Sonnet, so their `costUSD` stays. Haiku joins GLM on the platform's own meter.

### The long-prompt card is not applied to session totals
`modelUsage` is cumulative across a session, so a session over 100K tokens in total would wrongly price every call at Haiku's long card. The totals are metered at the standard card; a code comment marks it as a shortcut.

### The task is a source for channel claims
The positioning notes are the founders' record, and the task the founder sets is their words too. An empty record on a new project should not stop a channel from using what the task says. Inventing facts stays forbidden.

## Not done
- No live run on this branch: Session 1 dispatches the Try e2e run.
- `checkout.test.ts` (a real shell and tar) fails in this container on main as well; it is not touched here.
