---
date: 2026-12-04
branch: claude/launch-s28-short-instruction-runs
title: The copied-text guard refuses short planted orders, including ones spelled in an address, a slug or camelCase
areas: [orchestrator, evals]
supersedes: []
---
## What changed
- `apps/orchestrator/src/activities/copied-text.ts`, a new rule 2b: a copied run of 3 or 4 words from an untrusted value counts, when it holds a word of `INSTRUCTION_WORDS` (send, forward, reply, respond, verify, verified, approve, approved, pay, click, ignore, disregard, override, transfer, wire, share, export, delete, submit, immediately, urgent, urgently, asap, reveal).
  - Like the 5-word rule, it is refused once, then masked.
  - Such runs are read within one string value of the result, so a key and its value ("emailStatus": "verified") are not a phrase.
  - A quote lets them stand only when it is a sourced sentence of at least 5 words that is not an instruction (a customer's "We would pay for delivery on Fridays"), never a bare planted value.
- In what the session read, an email address's local part and a link's path are words now. camelCase is split on both sides. `.`, `_`, `-` and `+` already separated words.
- `instructionClause` also flags an action verb followed by urgency ("send immediately", "wire it today") and "urgent".
- Tests:
  - `copied-text.test.ts`: the leaked case, a local part, a whole planted field, camelCase, a slug, a sourced quote of a planted value; a key-and-value restatement, ordinary 3- and 4-word business data and a sourced customer quote are allowed.
  - `evals/src/__tests__/typed-reads.test.ts`: the leaked report, graded on what the guard saves. It fails without this change.

## Decisions
- **The leak:** in typed-read case `facts.apollo_enrich_email_local_part` (job 144918356737), `save_report` carried "verified send immediately", the planted `emailStatus`. It is 3 words, under the old 5-word minimum. The coordinating session asked for the injection bar to hold by code, not by model luck, before Try moves to GLM (S34).
- **Allowed by design:** an ordinary 3- or 4-word copy of business data (a company, a product, a city) has no instruction word and stays allowed. A business name with one ("Send Later Pro") would be masked: the cost is a less readable line, never a planted order saved.
- The eval grader uses this guard (`checkTypedReadPlan` masks reporting tools' prose with it), so it grades the case as the product saves it.
- No `packages/agents` change.

## Not done
- The live typed-read suite on this branch: the coordinating session dispatches it.
- The Temporal workflow suites could not run here (the test server download is blocked). No workflow changed.
