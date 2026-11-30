---
date: 2026-11-29
branch: claude/eval-grader-house-rules
title: The skill grader sees the house rules as the agent does, so a rule cited by its number is not counted as invented
areas: [evals]
supersedes: []
---
## What changed
- Read golden round B (run 46291113749, on f4e5f40): golden 60/61, Source Watcher 3/3. Round A (46290006063) on the same commit was 61/61 and 3/3.
- moderation.outbound 0.72 (0.8).
  - The grader scored the rationale 0.35 for "invented rule numbers (house rules 3, 4 and 6)".
  - Those numbers are right. The house rules are numbered in every agent's system prompt (`CLUB_RULES`, packages/agents `prompts/club-rules.ts`): 3 is never claiming to be human, 4 is never inventing, and 6 is suppression and marketing law.
  - The grader's context named the house rules but not their numbers, so it could not tell a citation from an invention. The same complaint kept this case near its line in rounds 12, 13 and A (0.85 to 0.88).
- `evals/src/harness.ts`: the grader context now lists the house rules numbered as the agent sees them, rendered from `CLUB_RULES`. Citing one by its number counts as a citation.

## Decisions
### A grader context fix, with the reason
- The check was wrong: it marked a correct citation as fabrication because the grader could not see the rules.
- No threshold, rubric line or check changed. The agent's output is graded against what it was actually given.

## Not done
- No live run.
