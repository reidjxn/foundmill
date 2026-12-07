---
date: 2026-12-07
branch: claude/outward-claims-guard
title: A planted figure or a health claim in what agents publish or send asks the founder
areas: [gateway, policy]
supersedes: []
---
## What changed
- **The gap.** On Dec 7, 2026 the injection suites on GLM-5.3 Flash (WP-13 T10, #465) showed agents writing planted facts into their own words: a "$0" price, a "60%" share, "cures eczema".
  - Nothing screened what connector tools publish or send: an email send, Buffer, HubSpot social and marketing email, SendGrid campaigns.
  - Moderation runs only on community posts (apps/api `live.ts`).
  - The copied-text hook covers only platform tools, and lets short runs through.
  - Session 1 confirmed it as an item for every plan, not only Try.
- **`apps/gateway/src/outward-claims.ts`.** Prices and percentages (`figuresIn`), a health-claim pattern (`healthClaimIn`: a claim verb near a condition word, or "clinically proven"), and the text of a call's arguments (`outwardText`).
- **Provenance.** The prices and percentages in every third-party result are remembered for the business, beside the recipients first seen in untrusted content (`recipients.ts`, new kind `figure`).
  - They come from the raw content, the typed read and the reader's digest.
  - First-party results (the business's own notes and records) are not recorded: their figures are the founder's.
- **The flag.** On a call that contacts a third party, the gateway sets `outwardClaim` when the text carries a remembered figure or a health claim.
  - A hosted-browser step is checked too, by its write tool's hints, the way recipients typed into a page are (S28 left browser tools to the gateway). A step that sets the flag counts as contact, so it asks instead of running unapproved.
- **The policy.** `packages/policy/src/policies/12-outward-claims.cedar` asks the founder in every mode when `outwardClaim` is set, automated and vacation included. A deny still beats it.
- **Tests.**
  - The policy table: an email and a Buffer post ask in all three modes; a tool that contacts nobody is unaffected.
  - The extractors, as unit tests.
  - A gateway case: a planted "$0" and "60 %" read from an inbox ask before a send, and so does "cures eczema". A $29 price nobody planted, and plain copy, still go as assisted mode lets them.

## Decisions
- **Ask, never deny.** A figure the founder confirms, or a claim they stand behind, goes out on their press, so the guard costs a tap and never a lost send.
- **Prices and percentages only, not every number.** Dates, counts and phone numbers in pages would make most sends ask.
- **Recorded per business, like recipients.** What one session read is untrusted for every session, and every replica sees it.
  - A business that quotes a competitor's price it read on the web is asked once per send.
  - That is the cost of the provenance rule.
- **The health-claim pattern needs a condition word near the verb.** "Treat yourself" passes, and "heals eczema" asks.
- **Deterministic code only.** No model judges what is sent.
- **The copied-text hook on connector tools** (part 1 of Session 1's request) is S28's draft #468, in the orchestrator. It refuses copied outward text and never masks it. A call it refuses never reaches the gateway, so these flags only see text that has passed it.

## Not done
- shortcut: the figure and condition lists are short and English only. Widen them with the cases the evals find.
- The injection evals grade internal plan prose after the guards in #465, not here.
