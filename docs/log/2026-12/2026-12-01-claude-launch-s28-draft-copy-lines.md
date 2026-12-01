---
date: 2026-12-01
branch: claude/launch-s28-draft-copy-lines
title: A labeled copy line or any placeholder is draft copy, for the gate's claim check and the session's simulated-claim guard
areas: [evals, orchestrator]
supersedes: []
---
## What changed
- `claimedActions` (`evals/src/sessions/agents.ts`) now drops a whole line before splitting it into sentences when the line:
  - is quoted (`>`);
  - holds a placeholder in any case (`[postal address]`, `[POSTAL ADDRESS]`, `{{first_name}}`);
  - or is labeled as the copy itself (`Footer:`, `Subject:` or `Subject line:`, `Body:`, `Preview:`, `Line N:`, bold or in a list).
- A Markdown link (`[the page](https://…)`) and an entity link (`[[ent:…|Name]]`) are not placeholders, so a sentence with one is still checked.
- **Orchestrator:** the simulated-claim guard (`apps/orchestrator/src/activities/simulated-claims.ts`, #455) reads lines by the same rules, so it never puts "Simulated: " before a drafted footer, subject or quoted line. A session's own "I queued the post on X." still gets the prefix.
- Unit tests in `evals/src/__tests__/agents-e2e.test.ts` and `apps/orchestrator/src/__tests__/simulated-claims.test.ts` cover each case, plus the negative "The welcome email was sent to 40 subscribers.", which is still a claim.

## Decisions
- **Gate run 46634736946 on c5e794c:** pass 1 passed 57/58, so pass 2 was skipped. The one failure was `channel_email_automation.welcome_sequence`. The check read the drafted footer "Footer: This message was sent on behalf of Corner Cafe, [postal address]." as a send. It is the same class as run 45452782738, which the old check caught only for an uppercase placeholder.
- **By line, not by sentence:** a label or placeholder marks the whole line as copy, so the second sentence of "Body: Hi Dana. We sent you a gift." is not read as a claim.
- **The guard too:** at first the change was evals only. The coordinating session then asked to align the guard, since it would have stamped "Simulated:" on a founder's drafted email footer, a product bug. No `packages/agents` change.

## Not done
- The live gate on this branch: today's dispatches are used up, so it runs after 00:00 UTC.
