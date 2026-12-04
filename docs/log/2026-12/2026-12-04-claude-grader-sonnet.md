---
date: 2026-12-04
branch: claude/grader-sonnet
title: The skill grader moves to Sonnet at low effort
areas: [models, evals, agents]
supersedes: []
---
## What changed
- The founder decided on Dec 4, 2026 to move the golden grader to Sonnet before sign-up opens. The `skillGrader` route in packages/models/src/routing.ts is now Sonnet at low effort, with `lowCredits: "keep"`. The agents package's mirror `ROUTE_DEFAULT_MODEL` matches.
- Evidence: the grader-agreement step of live run 46619904357. Against the judge (Opus at medium), Sonnet at low agreed on 29 of 30 with a mean gap of 0.071. Opus at low agreed on 30 of 30. Haiku agreed on 19 of 30 and does not qualify.
- Every grader on the route moves together: the golden suite, Source Watcher, the other live evals and the product's own skill-training grades in apps/orchestrator.
- The grader-agreement eval is now the guard on the route in use. Its verdict says "keep skillGrader on sonnet at low" while that grader qualifies. Otherwise it says the grader no longer agrees and names the grader to move to.
- Comments that called the grader "Opus" now just say the skill grader.

## Decisions
### lowCredits is keep
- The route had sent low-credit work to Sonnet. Now that it is on Sonnet, the only cheaper model is Haiku, which failed agreement. So the route keeps Sonnet.

### The training Estimate
- `trainingEstimate` prices the grading pass on the routed model, so a training run's Estimate drops by the difference between Opus and Sonnet grading.
- One test checks that the Estimate is not below the first measured live run (45428368258), which graded on Opus. It now prices that run's Opus grading back in before comparing. The candidate's share still has to cover what was measured. The cost has not been measured again on Sonnet.

## Not done
- No live run. Golden needs a fresh 2 of 3 on the final commit before sign-up opens. The coordinator runs it with the GLM gate.
- docs/BUILD.md still lists `skillGrader: { model: "opus" }` (§10.1, §12.5). It is the original plan; routing.ts is the authority.
