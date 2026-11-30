---
date: 2026-11-29
branch: claude/lovable-stops-our-build
title: Choosing Lovable takes the app off the engineering agents' roadmap; one press gives it back
areas: [db, api, orchestrator, agents, modules, evals, web]
supersedes: []
---
## What changed
- Migration 0177 adds `businesses.app_builder` (`'lovable'` or null, null by default). Pressing Build it with Lovable on the Chief of Staff's note sets it to `'lovable'`; Build it ourselves sets it back to null (`repos.businesses.setAppBuilder`).
- With `'lovable'`, nothing plans the app as engineering work:
  - `repos.product.untaskedRoadmap` returns no items, so the round of work's roadmap planning and the brief's "Roadmap without tasks" skip the app.
  - Approving the plan (`startBuilding`) plans only the site's first build, the project's own page, when the code lands on the Foundmill site, and nothing else.
  - The "Building starts" note says Lovable builds the app and what the team still builds, never "Nothing was planned yet" (`LOVABLE_BUILDS_THE_APP`).
  - The Chief of Staff's brief carries `APP_IN_LOVABLE_SECTION` (packages/agents `build-choice.ts`): plan no engineering tasks for the app's features; the page, booking, payments and everything else go on as usual.
- One press to switch back (founder, Nov 29, 2026): Product › Roadmap shows "Your app is built in Lovable" with a Build it ourselves button (`product.roadmap.buildOurselves`, audited). The roadmap is the engineering agents' again from the next round of work.
- Tests:
  - db: the roadmap query with and without Lovable, and the migrations list;
  - api: the press stores the choice; plan approval with Lovable plans none of the roadmap; the note copy; switching back;
  - orchestrator: the brief with and without Lovable;
  - Playwright: the Roadmap panel and its button (`build-choice.spec.ts`).
- Golden task `chief_of_staff.cycle_plan_app_in_lovable`: with the section in the brief, the plan starts the page and the research and does not start the app's dashboard or sign-in.

## Decisions
### A column, not a reading of the answered note
The choice is read on every round of work and every plan approval. A column the press writes is one indexed read, and switching back is one update. Deriving the choice from the last answered note would scan the Inbox and could not be switched back without a new note.

### Only the roadmap leaves the engineering team
The roadmap the plan drafted is the app's features, so with Lovable none of it is planned as engineering work. The project's Foundmill page (the site's first build), booking and payments are not roadmap items and stay the team's. Research, distribution, finance and legal are untouched.

### Switching back plans from the next round of work
Build it ourselves clears the choice. The next round of work's planner then plans the Now items, as it does for any roadmap without tasks, rather than starting a planning run at the press.

## Not done
- Nothing moves work already planned in Lovable back into the roadmap: Lovable's project stays the founder's in their Lovable workspace.
