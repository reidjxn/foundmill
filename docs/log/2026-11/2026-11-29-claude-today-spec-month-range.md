---
date: 2026-11-29
branch: claude/trusting-goldberg-28k3rx
title: Today spec accepts a first-week range that crosses a month
areas: [web, e2e]
supersedes: []
---
## What changed
- `apps/web/e2e/today.spec.ts` checked the "Days 2–3" date with a pattern that allowed only a range inside one month ("Nov 8 – 9 (Estimate)"). On Nov 29 the range is "Nov 30 – Dec 1 (Estimate)", so the nightly Playwright run failed. The pattern now accepts an optional second month name.

## Decisions
- Spec only. The product is right: `dayRangeWords` in `packages/shared/src/first-week.ts` repeats the month only when it changes, which is the US date rule in FOUNDMILL.md ("Oct 30 – Nov 2").
- Held until the launch gate on f4e5f40 had started, so the gate ran on one commit.

## Not done
- Nothing else in the spec changed.
