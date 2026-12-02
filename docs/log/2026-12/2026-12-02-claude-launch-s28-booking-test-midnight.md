---
date: 2026-12-02
branch: claude/launch-s28-booking-test-midnight
title: The double-booking test picks four consecutive slots, so it no longer fails near the project's midnight
areas: [api, shared]
supersedes: []
---
## What changed
- `apps/api/src/__tests__/booking.test.ts`, "two visitors cannot both confirm overlapping times, buffers included": the test takes the first four offered slots that are 30 minutes apart, instead of the first four in the list.
- `packages/shared/src/booking.test.ts` has a fixed-clock test of `slotStarts` at 10:03 PM in New York with a 60-minute lesson and a 30-minute buffer:
  - 11:30 PM is not offered, because the lesson would cross the day's window;
  - after a 10:30 PM booking, 12:00 AM is free and 11:00 PM is not.

## Decisions
- **Not a race, and no product change:** PR #454 failed this test in run 46799604882, job "Unit (api 2 of 3)", at 03:03 UTC Dec 2, which is 10:03 PM in America/New_York, the test project's zone.
  - The failing assertion was the third hold, which is sequential, not concurrent.
  - The slots were 10:30 PM, 11:00 PM, then 12:00 AM: a start is offered only when the lesson fits in that day's window.
  - The test assumed the first four slots were 30 minutes apart. So its "third slot" was 90 minutes after the first, exactly when the first booking's buffer ends, and the hold was rightly allowed.
- The test failed only when it ran from about 9:30 PM to midnight New York time, which is why it passed on main.
- The database already refuses real overlaps: `bookings_no_overlap`, an exclusion constraint on the buffered `busy` range (migration 0161). The concurrent test in the same run passed.

## Not done
- Nothing else. The booking confirm path is unchanged.
