---
date: 2026-12-04
branch: claude/status-rebuild-dec-4
title: STATUS.md rebuilt from the truth on Dec 4, covering Nov 24 to Dec 2 and the founder's steps before sign-up opens
areas: [docs]
supersedes: []
---
## What changed
- `docs/holistic-plan/STATUS.md` was rebuilt on Dec 4 from four sources: the merged pull requests on main (up to #458), the open pull requests (only #459), the package files' ticks and docs/log up to Dec 2.
- #303, #372, #377 and #378 were still listed as open. They are now shown as merged.
- New: a "Merged Nov 24 to Dec 2" section covering:
  - the launch gate, which passed on Dec 2;
  - golden's 2 of 3 rule;
  - the copy checks and the Buffer channels;
  - Lovable and its current state;
  - monitoring and the journey test;
  - the hosted browser's checks and Skins.
- New rows for WP-05 T19, T20 and T21 to T26.
- Rows changed:
  - merged: WP-08 T6 and T8, WP-09 T10, WP-14 T9, WP-01 T8;
  - partly merged: WP-08 T4 and T12;
  - done or partly done: WP-00 S4 and S12.
- Each row still not started now says what it waits on.
- New section "What is left before sign-up opens", listing only the founder's steps.

## Decisions
- **Edited by Ops S33, not Session 1:** the coordinating session (Session 1) allowed it this time.
- **The launch gate passed on Dec 2:** that comes from the coordinating session. It is not in docs/log, so the file says it was reported.
- **WP-05 T20 stays not started:** #391 is titled "WP-05 T20", but it ships `read_product` as the business's own notes. The package file's T20 is a measurement of "dependency" blocks, and it is not ticked.
- **WP-08 T4 and T12 are partly merged.** The Nov 19 log entry `beautiful-turing-ke5wjw` (#354) says it built each "in part", and neither is ticked.
- **WP-00 S4 is done:** Wait for CI must be on, because on Dec 3 it held a gateway redeploy.
- **WP-01 T8:** #38 is closed without merging (GitHub API).
- **WP-01 T2:** the nightly lane runs; #387 fixed its red run of Nov 23.
- **Lovable's state** is as the coordinating session reported it on Dec 3:
  - the one-click connect is blocked, because Lovable allows only allowlisted redirects or a Business-workspace custom OAuth client;
  - Build with URL is live;
  - a partnership request is pending the founder.
- **The founder's list** leaves out Desktop and Session 11 steps, such as the `sites` variables, Z2 and dropping `bak_20261013`. It keeps only what the founder does in person.
- **Two build items are listed separately:** the golden grader's move to Sonnet, and the GLM switch with GLM in the gate. The founder put them before opening on Dec 4.
- **Recorded as the coordinating session reported them (Dec 4):**
  - the before-opening list;
  - Lovable's Business-workspace OAuth client;
  - SEO and GEO page edits from the Board apply automatically, with an activity record and Undo.

## Not done
- Nothing was checked against production. The "Unknown" section says so.
