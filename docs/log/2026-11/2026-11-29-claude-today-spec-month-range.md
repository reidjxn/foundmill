# Today spec: a first-week range that crosses a month

**What changed.** `apps/web/e2e/today.spec.ts` checked the "Days 2–3" date with a pattern that only allowed a range inside one month ("Nov 8 – 9 (Estimate)"). On Nov 29 the range is "Nov 30 – Dec 1 (Estimate)", which `dayRangeWords` in `packages/shared/src/first-week.ts` writes correctly (the month is repeated only when it changes), so the nightly Playwright run failed. The pattern now allows the second month name.

**Judgment calls.** Spec only; the product's format is the US date rule in FOUNDMILL.md ("Oct 30 – Nov 2"). Held until the launch gate on f4e5f40 finished, so the gate ran on one commit.
