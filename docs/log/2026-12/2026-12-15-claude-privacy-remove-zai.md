---
date: 2026-12-15
branch: claude/privacy-remove-zai
title: Z.ai leaves the privacy policy while GLM is off; the launch gate can run on Try
areas: [web, legal, evals, ci]
supersedes: []
---
## What changed
- **Privacy policy.** The founder, Dec 15, 2026: "remove Z.ai". No project data goes to Z.ai while GLM-5.3 Flash is off (Try launches on Haiku 5.5, #471). The "AI and your content" paragraph now names Anthropic and OpenAI, the Z.ai processor entry is gone, and `PRIVACY_UPDATED` is Dec 15, 2026.
- **Launch gate on Try.** `.github/workflows/evals-agents-e2e.yml` takes a `plan` input (`platform`, the default, or `try`). With `try` the run sets `EVAL_FREE_PLAN=1`, and `evals/src/sessions/harness.ts` puts every project on Try with `FREE_SESSION_MODEL=haiku` and no Z.ai key, so sessions run on Haiku 5.5.
  - The gateway's reader runs through `gatePlatformModels` on Try, as in production. Ported from parked #465 with GLM removed. No grader or threshold changed.
- **Fix.** A free case read the project's plan after switching it to free, so it restored "free" and every later case stayed on the free plan. The plan is now read before the switch (as on #465).

## Decisions
### EVAL_FREE_PLAN is set in a step, not in the job's env
An empty `EVAL_FREE_PLAN` fails the env schema (`z.enum(["1"])`), so the workflow writes it to `$GITHUB_ENV` only on a Try run.

### The reader is gated only on Try
A platform run keeps its reader on Anthropic as routed, unchanged; only a Try run goes through `gatePlatformModels`, so who pays decides the reader's model as it does in production.

## Not done
- **Z.ai comes back to the policy the day GLM is turned on** (`ZAI_API_KEY` set in production, #465), with `PRIVACY_UPDATED` moved again.
- The international transfers paragraph still says "the United States or Singapore". No listed processor is in Singapore now. Left for the founder, because it is legal copy outside the approved change.
