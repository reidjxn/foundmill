---
date: 2026-12-04
branch: claude/scheduled-checks-never-block-deploys
title: The launch gate passed on Dec 2, 2026 - golden 2 of 3 per case on ce93fb9, and every agent end to end on c35c2c7
areas: [evals]
supersedes: []
---
## What changed
- Nothing in code. This entry records that the launch gate passed, with the runs that prove it. The results are as the coordinating session (Session 1) reported them, checked against each run's GitHub record on Dec 4.
- **Golden and Source Watcher, on commit ce93fb9**: three live runs of `evals-models-live.yml` ("Model routing evals (live)"), all on Dec 1, 2026.

  | Run | Golden | Source Watcher | The run's own conclusion |
  | --- | --- | --- | --- |
  | 46543110393 (round 3) | 62 of 62 | 3 of 3 | failure, from the Grader agreement step only; Golden tasks and Source Watcher passed |
  | 46614405922 (round 4) | 61 of 62; `channel_geo.panel` failed | 3 of 3 | failure, from the Golden tasks step |
  | 46619904357 (round 5) | 62 of 62 | 3 of 3 | success |

- So every golden case passed in at least 2 of the 3 runs, and Source Watcher passed every case in each run.
- **The agent gate, on commit c35c2c7**: run 46776740405 of `evals-agents-e2e.yml`, Dec 2, 2026, concluded success. All 58 of 58 agent sessions passed, in both passes.

## Decisions
- **It meets the founder's Nov 24 rule:** "100% of our agents have to work end to end for our users when we launch, otherwise we're not launching." The agent gate stays strict: every session passed, in two consecutive passes.
- **It meets the founder's Dec 1 rule, "2 of 3 per case"** (`2026-12-01-claude-golden-two-of-three`): on one commit, golden runs 3 times live and every case passes in at least 2 runs. Source Watcher must pass every case in each of the 3 runs.
- **A red run conclusion is not a red golden result.** Run 46543110393 concluded failure because of the grader-agreement suite, which is not part of the gate.
- **`channel_geo.panel`'s failure got its product fix,** as the Dec 1 rule asks ("every failure still gets a product fix"). #454 makes the GEO plan call its measurement approximate (`2026-12-01-claude-golden-round4-fixes`). That fix merged after ce93fb9, so the gate result above does not include it.
- **Kept in this branch's pull request** at the coordinating session's request, as a separate file so each entry stays about one subject.

## Not done
- This entry does not open sign-up. `SIGNUP_OPEN` waits on the founder's steps in docs/holistic-plan/STATUS.md, "What is left before sign-up opens".
