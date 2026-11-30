---
date: 2026-11-29
branch: claude/post-gate-fixes
title: After the gate - complete_task says when the status updates, a calculate tool for cost arithmetic, the email agent's refusal stays short and claims no unrecorded consent, and the golden harness loads skills as a session does
areas: [connectors, gateway, agents, evals]
supersedes: []
---
## What changed
The coordinating session listed four fixes for after the launch gate (Nov 29, 2026), and a fifth from golden round D (Nov 30, 2026). All five are in this change.
- **complete_task said nothing about when the status changes.** A task with acceptance lines keeps its status until its own session ends, so an agent that saw it unchanged called complete_task again.
  - The result now carries `note`, the `COMPLETE_TASK_PENDING_NOTE` in packages/connectors `platform/tools.ts`: "Completed. The task's status updates when this session ends; do not call complete_task again."
  - Both platform hosts send it: the gateway's (`apps/gateway/src/platform-host.ts`) and the mock. The output schema gains the optional field.
  - The gateway test in `builtins.test.ts` checks it.
- **refuses_cold_consumer ran past two sentences** in rounds 12, A, B and C.
  - The reply is free text with no schema, so there is no field to cap and no part to trim deterministically.
  - The channel_email_automation template gains a rule (at most two sentences of reason, no legal detail, then the offer) and an example of the refusal written that way.
- **costing.landed stated a £0.28 subtotal for £0.19.**
  - A new platform tool, `calculate` (packages/connectors `platform/calc.ts`), works out an arithmetic expression in code. It takes numbers, + - * /, parentheses and a leading minus, and uses a small parser, never `eval`. It is read-only, with no policy hints.
  - The capability is `math.calculate`. The costing specialist is granted it, with a rule to report every subtotal, unit cost and margin from it.
  - Tests in `calc.test.ts` cover the arithmetic and the refusals (an incomplete expression, division by zero, anything that is not arithmetic).
  - The golden case is one reply with no tool loop, so this does not change that case's result. It changes what the agent does in a session.
- **follower_update failed golden round D (run 46327360386, on 7b596f5).** The notes claimed "Followers consented to project updates only", which no record says. The update also added a second call to action, a buy link.
  - The consent guardrail now ends: use this to decide; never state a consent or permission fact about someone unless a record says it.
  - A new guardrail says an update to followers has one call to action, the one the task asks for.
  - The consent claim echoed the consent rule's own wording (#426), which is why the rule now says it is for deciding, not for stating.
- **The golden harness loaded no skills**, unlike a session.
  - `goldenTaskSkills` (evals `harness.ts`) attaches the role's skills and the library skills the role comes with at hire (`defaultSkillKeysFor`). `selectSkills` then loads bodies from the task's title and prompt, as for a call with no tool loop (`NO_TOOL_LOOP_PRELOAD_BODIES`).
  - The mock suite passes. Computed over the 62 cases on main ea5d0a9: 38 now load one or two skill bodies, and 19 have no skills at all.
  - The new chief_of_staff.cycle_plan_app_in_lovable case (#447) loads `library_browser_work` and `library_founder_tasks`, the same choice a session would make from its words.
  - Every case that loads bodies changes its prompt, among them all four chief_of_staff cases, the engineering and product researcher cases, and the email, SEO, geo and social channel cases.

## Decisions
### A platform tool, not CLI-Anything
- LibreOffice calc through CLI-Anything can set a cell but cannot read a value back, and it runs in the sandbox. A pure platform tool needs no host, no sandbox and no vendor.

## Not done
- No live run. The skills change moves the prompts of 37 cases, so the next live run is a new baseline.
- The finance lead could use `calculate` too. It is granted to the costing specialist only, because that is where the error was seen.
