---
date: 2026-12-04
branch: claude/scheduled-checks-never-block-deploys
title: A scheduled live eval or nightly check never fails its workflow run, so it cannot block a Railway deploy
areas: [ci]
supersedes: []
---
## What changed
- `.github/workflows/evals-go-to-market.yml`, `evals-outcomes.yml` and `nightly.yml`: on a `schedule` run, the job and its work steps have `continue-on-error`.
  - The workflow run concludes success, and the job's check run stays green.
  - A failed step still runs the final "Open or update the issue" step, which also writes an `::error` annotation and a step summary.
- A run started by hand (`workflow_dispatch`) still fails as before.
- `evals-go-to-market.yml` gets the issue step and `issues: write` for the first time (label `go-to-market-evals-red`). Before, its failures reached nobody but the red check.

## Decisions
- **The incident:** on Dec 3, 2026 the scheduled go-to-market evals failed at 01:22 UTC on main's head, 66db9ac. Railway's Wait for CI then skipped the founder's gateway redeploy, and production ran without a new secret until a manual redeploy.
- **Why (b), not a Railway setting:** Railway's docs (docs search, Dec 4, 2026) say Wait for CI holds a deploy "until every GitHub Actions check suite on the commit has finished. Railway looks at the conclusion of each workflow run, not at individual jobs." No workflow or check-name filter is documented, so it cannot be told to wait for CI only. No Railway change is needed.
- **Why not another ref:** a `schedule` run always reports on the default branch's head commit, whatever it checks out.
- **Job and step both:** step-level `continue-on-error` keeps the job's check run green, so nothing on the commit reads red. Job-level is the backstop for a setup step (checkout, install) that fails, so the workflow run still concludes success.
- **The signal stays:** a failed night opens or updates an issue through `scripts/open-or-update-issue.sh`, the same path as ci-alert.yml (WP-01 T2), and GitHub emails the repository's watchers.

## Not done
- `ci.yml`'s nightly full run (cron 43 4 * * *) also reports on main's head, so a red nightly CI can still hold a deploy. It is left as it is: ci-alert.yml opens the issue from that run's `failure` conclusion, so changing it needs ci-alert reworked. The coordinator decides.
- Live eval workflows started by hand on main (free plan, models, agents e2e, training) still fail red and can hold a deploy of that commit. That is rare and on purpose.
