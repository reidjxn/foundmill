---
date: 2026-11-29
branch: claude/post-gate-fixes
title: After the gate - complete_task says when the status updates, the email agent's refusal stays short, and the golden harness loads skills as a session does
areas: [connectors, gateway, agents, evals]
supersedes: []
---
## What changed
The coordinating session listed four fixes for after the launch gate (Nov 29, 2026). Three are in this change.
- **complete_task said nothing about when the status changes.** A task with acceptance lines keeps its status until its own session ends, so an agent that saw it unchanged called complete_task again.
  - The result now carries `note`, the `COMPLETE_TASK_PENDING_NOTE` in packages/connectors `platform/tools.ts`: "Completed. The task's status updates when this session ends; do not call complete_task again."
  - Both platform hosts send it: the gateway's (`apps/gateway/src/platform-host.ts`) and the mock. The output schema gains the optional field.
  - The gateway test in `builtins.test.ts` checks it.
- **refuses_cold_consumer ran past two sentences** in rounds 12, A, B and C.
  - The reply is free text with no schema, so there is no field to cap and no part to trim deterministically.
  - The channel_email_automation template gains a rule (at most two sentences of reason, no legal detail, then the offer) and an example of the refusal written that way.
- **The golden harness loaded no skills**, unlike a session.
  - `goldenTaskSkills` (evals `harness.ts`) attaches the role's skills and the library skills the role comes with at hire (`defaultSkillKeysFor`). `selectSkills` then loads bodies from the task's title and prompt, as for a call with no tool loop (`NO_TOOL_LOOP_PRELOAD_BODIES`).
  - The mock suite passes. Computed over the 61 cases: 37 now load one or two skill bodies, 42 carry a skills index, and 19 have no skills at all.
  - Every case that loads bodies changes its prompt, among them all four chief_of_staff cases, the engineering and product researcher cases, and the email, SEO, geo and social channel cases.

## Decisions
### costing.landed arithmetic is not in this change
- The golden case is one reply with no tool loop, so a calculator tool could not change its result.
- The tool catalog has no calculator. LibreOffice calc through CLI-Anything can set a cell but cannot read a value back.
- A deterministic sum check needs a new platform tool, with grants, policy, both hosts and tests. That deserves its own pull request.

## Not done
- No live run. The skills change moves the prompts of 37 cases, so the next live run is a new baseline.
- A platform calculate tool for the costing agent.
