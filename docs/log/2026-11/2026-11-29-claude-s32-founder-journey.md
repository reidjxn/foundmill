---
date: 2026-11-29
branch: claude/s32-founder-journey
title: A new founder's whole first path in one spec, locally and on production, with test projects counted nowhere
areas: [web, e2e, api, gateway, db, ci]
supersedes: []
---
## What changed
- `apps/web/e2e/founder-journey.spec.ts`: one spec walks a new founder's first path on one project. It signs in, takes the idea as written, takes charge, and waits for the plan, page and build notes.
- It then approves the plan, publishes the page, presses Continue once, opens `/p/<slug>` signed out at 390 px and reads "Your page went live" on Today. Before this, each step had its own spec on its own project.
- The same spec runs on production with `JOURNEY_TARGET=production`. The run uses `apps/web/playwright.production.config.ts` and `.github/workflows/journey-production.yml`, which is hand-dispatched only and sits under the live-eval daily cap.
- Migration 0178: `businesses.is_test`. The api sets it at Take charge for an account in `TEST_USER_IDS`. `real_businesses` and every count in `repos.metrics` leave it out, the north star included.
- The gateway refuses any call from a test project that contacts a third party, unless every recipient is an email at `TEST_OUTBOUND_DOMAINS` (`apps/gateway/src/test-project.ts`, policy id `test-project`, "Not sent: test project").
- docs/DEPLOY.md: "The production journey", the founder's setup and how to start each run. `.env.example` gains the two variables.

## Decisions
### Sign-in on production: the founder sends the code, the run uses it
Production sign-in is a magic link or a code behind Turnstile, and nothing may get past a bot check. So the founder presses Send in person and starts the workflow with the code.
The spec checks the code with Supabase's `verifyOtp`, which the bot check does not cover. `createServerClient`'s `setAll` writes the exact cookies the web would, and the run gives those to the browser.
There is no password, no long-lived credential, no test route on the api and no service-role key in CI. The cost is no schedule (Session 1's call).

### `is_test`, not `is_demo`
A sample allows simulated results and is skipped by founder email, so it would prove nothing. A test project behaves as a real one and is only left out of counts. The `honesty_*` counts in metrics keep test projects in, because a fabricated row on a test project is a bug worth seeing. `cost-report.ts` keeps them too: the run's spend is real money.

### The gateway guard is strict
A test project's outward call must name recipients, and every one must be an email at an allowed domain. A post that names nobody, a phone number or a link is refused. Unset `TEST_OUTBOUND_DOMAINS` means it contacts nobody. The guard runs before Cedar and before anyone is asked, so no approval note is written for it.

### Security review (Nov 30, 2026): two holes closed before merge
The first guard read every address-shaped string in a call's arguments, so one allowed address padded into an unused argument let a call through to strangers. It now reads only a mail tool's typed recipient fields (`mailRecipientEmails`), and refuses every other tool that contacts someone.

A hosted-browser step's class can clear `contactsThirdParty`, so the guard also reads the tool's static hints, which refuses every outward browser step from a test project. The public page's own mail (follow confirmations, bookings, follower updates, answers) now follows the same domains, through `preparePlatformMail` and the two routes that do not use it.

Left as they are: an owner's own Supabase token could change `is_test` through the table-level update grant, as it could `is_demo` today (the Data API is off on production). The founder-executed route is not checked (only the founder's own press reaches it). Remote tools that publish without contacting anyone are not refused (the test account connects none).

### The round of work runs only on production
The local e2e stack is one process on PGlite, with no Temporal, orchestrator or gateway. There, Continue writes one note and says the team cannot run. The spec accepts that locally and requires a started round on production. Running the orchestrator locally would need shared Postgres and Temporal, which is out of this change's scope.

### Archive, not delete, at the end
Scheduling deletion needs a sign-in within the last 10 minutes (`REAUTH_WINDOW_MS`), and the run is longer than that. The run archives the project. Archived projects do not block the next run: plan project limits are not enforced while sign-up is invite-only.

## Not done
- The production run itself: it waits for the founder's setup (DEPLOY.md) and their go.
- Running a real round of work on the local stack (see above).
- The gateway guard reads recipients from the tool's arguments. A hosted-browser step that posts is not covered by it. The test account connects no sites, so none can run.
