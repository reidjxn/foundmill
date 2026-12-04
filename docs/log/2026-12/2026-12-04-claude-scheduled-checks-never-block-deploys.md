---
date: 2026-12-04
branch: claude/scheduled-checks-never-block-deploys
title: Live eval and nightly workflow runs always conclude green, so a failed run cannot hold a Railway deploy
areas: [ci]
supersedes: []
---
## What changed
- Seven workflows now set `continue-on-error: true` on their job, on every event type:
  - the scheduled ones: `evals-go-to-market.yml`, `evals-outcomes.yml` and `nightly.yml`;
  - the hand-run ones: `evals-agents-e2e.yml`, `evals-models-live.yml`, `evals-free-plan.yml` and `evals-training-live.yml`.
- The workflow run concludes success. The job's own check still shows its real result.
- Each job ends with a "Result" step, which prints PASS or FAIL. On FAIL it also:
  - writes an `::error` annotation and a "FAIL" line in the step summary;
  - exits 1, so the job's check stays red.
- Each job has the output `result` (`pass` or `fail`).
- Issues open only on a scheduled run:
  - `nightly.yml`'s issue step is now schedule-only (it also ran on a run started by hand);
  - `evals-outcomes.yml` was already schedule-only;
  - `evals-go-to-market.yml` gets the issue step and `issues: write` for the first time (label `go-to-market-evals-red`). Before, its failures reached nobody.

## Decisions
- **The incident:** on Dec 3, 2026 the scheduled go-to-market evals failed at 01:22 UTC on main's head, 66db9ac. Railway's Wait for CI then skipped the founder's gateway redeploy, and production ran without a new secret until a manual redeploy.
- **Why the workflows change, not a Railway setting.** Railway's docs (docs search, Dec 4, 2026) say:
  - Wait for CI holds a deploy "until every GitHub Actions check suite on the commit has finished";
  - "Railway looks at the conclusion of each workflow run, not at individual jobs".
  - The docs name no filter by workflow or check name, so Railway cannot be told to wait for CI only. No Railway change is needed.
- **Why not another ref:** a `schedule` run always reports on the default branch's head commit, whatever it checks out.
- **Every event type, not only schedule** (coordinating session, Dec 4): the launch gate and other live evals run by hand on main fail often during fix rounds. Each failure held a deploy the same way. Their runs are read from the logs anyway.
- **Job-level, not step-level:**
  - GitHub's `jobs.<id>.continue-on-error` lets the workflow run pass when the job fails.
  - The job's check run still reads failure, so the real result stays visible on the commit and in Actions.
  - Every step keeps its existing order and conditions, for example pass 2 of the gate runs only after pass 1 passed.
  - This follows GitHub's and Railway's docs. No real run has been observed yet.
- **The signal stays:**
  - a scheduled failure opens or updates an issue through `scripts/open-or-update-issue.sh`, the same path as `ci-alert.yml` (WP-01 T2);
  - every failure shows FAIL in the Result step and its annotation.

## Not done
- `ci.yml`'s nightly full run (cron 43 4 * * *) also reports on main's head, so a red nightly CI can still hold a deploy. The coordinating session chose to leave it and `ci-alert.yml` as they are.
