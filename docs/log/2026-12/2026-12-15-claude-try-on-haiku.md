---
date: 2026-12-15
branch: claude/try-on-haiku
title: Try launches on Haiku 5.5; GLM-5.3 Flash is parked and hidden until it is configured
areas: [api, orchestrator, dugout, modules, web]
supersedes: []
---
## What changed
- **The decision.** The founder, Dec 15, 2026: "launch Try on Haiku and park the GLM PR". The GLM work (WP-13 T10) stays on draft PR #465, branch `claude/wp13-t10-try-on-glm`, untouched.
- **Where GLM stood when parked** (#465 head `677a4ae9`, draft): the last GLM-5.3 free-plan run, 49425828138 on `0390eedc`, scored injection 20/25, typed-read 5/5, foundations 1/5, staged 2/5, composer 14/100, conversation 14/18, and e2e 56/58 and 57/58. Full GLM-5.3 cost about 12 times Flash per e2e pass ($8.00 to $8.76 against $0.65, Estimate).
- **Sessions.** `freeSessionModel` (apps/orchestrator `session.ts`) and `modelGateFor().inUse` (apps/api `model-gate.ts`) no longer run an agent stored on GLM on GLM when `ZAI_API_KEY` is unset: it runs on Haiku 5.5. Before, such an agent fell through to its own model, GLM.
- **Model dialog.** `agent.model.compare` offers GLM only while `ZAI_API_KEY` is set (and never on an own Anthropic key); `agent.model.set` refuses GLM without the key. The GLM code paths stay for later.
- **Copy.** `UPGRADE_OR_OWN_KEY_MESSAGE` and `BetterModelsPrompt` say "On the Try plan your team runs on Haiku 5.5. Opus and Sonnet come with a paid plan ...". The GLM option descriptions no longer say it runs a free team.
- **Tests.** apps/api `agent-model-gate.test.ts` covers no key (no GLM option, set refused, stored GLM shown as Haiku) and with a key; `session-live.test.ts` covers GLM without a key; `free-plan-models.spec.ts` asserts no GLM radio and the Haiku copy.

## Decisions
### Production config, not a code default
Production runs with `FREE_SESSION_MODEL=haiku` and no `ZAI_API_KEY`. The code default of `FREE_SESSION_MODEL` stays `routed`: changing it would change every test and mock stack that relies on routed sessions. The only code change to session choice is that GLM is never chosen without the key.

### "Opus and Sonnet", not "Claude models"
Haiku 5.5 is a Claude model, so "Claude models come with a paid plan ... your team runs on Haiku 5.5" contradicted itself. The two messages now name Opus and Sonnet.

## Not done
- The privacy policy (apps/web `content/legal/privacy.ts`) still names Z.ai as a processor for the free plan. Legal copy waits for the founder.
- `FREE_PLAN_SWITCH_NOTE` in the orchestrator keeps "Claude models"; it names no GLM.
