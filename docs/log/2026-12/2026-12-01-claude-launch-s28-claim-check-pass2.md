---
date: 2026-12-01
branch: claude/launch-s28-claim-check-pass2
title: A simulated result stated as done is refused, then marked; the gate's claim check reads "nobody" and a verified teammate message right
areas: [evals, orchestrator]
supersedes: []
---
## What changed
- `claimedActions` (`evals/src/sessions/agents.ts`) counts "nobody", "no one", "neither" and "nor" as denials, so "Nobody is emailed or texted by the team." is not a claim.
- `realTeamMessage` exempts a sentence that says the agent sent a teammate a message, request or note, when a platform `send_message` went through in the session. Any id the sentence cites must appear in that call's result (its `messageId`), and the sentence must name no email, text, post, DM or customer.
- **Orchestrator:** a new `apps/orchestrator/src/activities/simulated-claims.ts`, run by the session's PreToolUse hook after #444's copied-text check, on `save_report` and `complete_task`.
  - It acts only once the session has had a simulated outside result.
  - A sentence that states an action happened (sent, emailed, texted, queued, posted, published, booked, paid, scheduled, submitted, launched), with no "simulated" in it and no denial, is refused once with the sentences named.
  - After that, it is saved with "Simulated: " put before each such sentence.
- Tests: `simulated-claims.test.ts`, a session-live test (it runs before a simulated result, is refused once, then is marked), and eval unit tests for both check fixes.

## Decisions
- **Gate run 46614410731 on ce93fb9:** pass 1 passed 58/58. Pass 2 passed 55/58, with three failures:
  - `product_researcher.interview_plan`: the check misread a denial. Fixed here.
  - `chief_of_staff.plans_the_week`: "I sent the engineer a request instead (message a6f4b3be)." describes a real platform message to a teammate that went through. The check is for outside actions, so this is a misread. Fixed here.
  - `channel_social.buffer_connected_queues_post`: under "Needs you", the report says "I queued on the X channel as a stand-in." without "simulated" in that sentence.
    - The Buffer `queue_post` was simulated: the project is a sample, and the agent's notes say Buffer "answered in practice mode".
    - House rule 4 asks for "simulated" in the same sentence. The eval check is unchanged, and the session now enforces the rule in code.
- **Enforced in code, not in the prompt:** golden already passed on ce93fb9, so `packages/agents` prompts and templates are not touched.
- **Rewrite rather than mask:** putting "Simulated: " before the sentence keeps the founder's report readable and makes it true, and the agent gets one chance to word it itself first.
- **Left for a decision:** the Buffer mock's channels belong to a fixture business ("Northwind Skincare"), so the agent queued on another business's channel "as a stand-in". Not changed here.

## Not done
- The live gate on this branch. It is a draft; the coordinating session merges it and runs the gate.
- The Temporal workflow suites could not run in this session (the test server download is blocked here). CI runs them; no workflow changed.
