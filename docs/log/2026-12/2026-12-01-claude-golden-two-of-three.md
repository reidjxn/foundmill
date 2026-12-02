---
date: 2026-12-01
branch: claude/golden-round4-fixes
title: Golden counts for launch as 2 of 3 per case
areas: [evals, docs]
supersedes: []
---
## What changed
- docs/holistic-plan/LAUNCH_EVALUATION.md records the founder's choice of Dec 1, 2026, "2 of 3 per case". On one commit, golden runs 3 times live, and every case must pass in at least 2 of the 3 runs.
- Source Watcher must pass every case in each of the 3 runs.
- The agent gate (evals-agents-e2e) is unchanged.

## Decisions
### Why the founder changed the count
- Rounds 1 to 4 each had a different case fall just under its bar, while the rest held. Two consecutive clean runs measured that run-to-run noise as much as the agents.
- Every failure still gets its product fix. No threshold or check changes with this rule.

## Not done
- The test still fails a single run on any failed case. The 2-of-3 count is read across runs by hand.
