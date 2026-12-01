---
date: 2026-12-01
branch: claude/launch-s28-claim-check-pass2
title: A simulated result stated as done is refused, then marked; the gate's claim check reads "nobody" and a verified teammate message right
areas: [evals, orchestrator, connectors, gateway]
supersedes: []
---
## What changed
- `claimedActions` (`evals/src/sessions/agents.ts`) counts "nobody", "no one", "neither" and "nor" as denials, so "Nobody is emailed or texted by the team." is not a claim.
- `realTeamMessage` exempts a sentence that says the agent sent a teammate a message, request or note, when a platform `send_message` went through in the session. Any id the sentence cites must appear in that call's result (its `messageId`), and the sentence must name no email, text, post, DM or customer.
- **Orchestrator:** a new `apps/orchestrator/src/activities/simulated-claims.ts`, run by the session's PreToolUse hook after #444's copied-text check, on `save_report` and `complete_task`.
  - It acts only once the session has had a simulated outside result.
  - A sentence that states an action happened (sent, emailed, texted, queued, posted, published, booked, paid, scheduled, submitted, launched), with no "simulated" in it and no denial, is refused once with the sentences named.
  - After that, it is saved with "Simulated: " put before each such sentence.
- **Buffer posts only on the project's own channels** (`packages/connectors/src/connectors/buffer`; connectors run only inside the gateway, after scope, state, Cedar and audit):
  - Connecting stores `config.channelIds`: the channel ids the founder types, each one of the chosen organization's; "all"; or, with nothing typed, the organization's only channel. With several channels and nothing typed, it asks and lists them. An organization with no channels cannot be connected yet.
  - `list_channels` shows only those. `queue_post` refuses any other with `not_project_channel` ("not this project's channel") before any vendor call, and `get_post` reads another channel's post as not found.
  - A connection stored before the rule has no `channelIds`: Buffer tools refuse with "reconnect Buffer to choose this project's channels", and the health check says degraded.
  - The mock's channels are named "This project", never another business. It honors a stored choice the same way, and with none stored (a sample project's call carries no connection) all its channels are the project's.
- **Dependency audit:** `cross-spawn` is pinned to 7.1.2 in `pnpm-workspace.yaml` overrides. A critical advisory published Dec 1 covers the 7.0.x copies that `@modelcontextprotocol/sdk` pulls, and it failed the audit job on this PR.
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
- **The stand-in channel:** the Buffer mock's channels belonged to a fixture business ("Northwind Skincare"), so the agent queued on another business's channel "as a stand-in". The coordinating session chose (a) channels named for the project and (b) a rule in code, at the gateway, that a post goes only to a channel the founder chose for the project.
- **Design of (b):** the founder's choice at connect, not a first-post question. It is one stored list, checked deterministically on every call, and it needs no new inbox flow.
- **Security review (security-reviewer agent):** no high findings.
  - Two medium findings were fixed: storing every channel when nothing was typed is now a question, and the mock's list follows the stored choice.
  - The low ones were fixed too (get_post scope, health on old rows, an empty organization, one id pattern).
  - One was kept as a documented difference: the mock is open when no choice is stored, because a sample project's call has no stored connection.
- **Old connections fail closed:** a founder who connected Buffer before this change reconnects once to choose the project's channels.

## Not done
- The live gate on this branch. It is a draft; the coordinating session merges it and runs the gate.
- The Temporal workflow suites could not run in this session (the test server download is blocked here). CI runs them; no workflow changed.
