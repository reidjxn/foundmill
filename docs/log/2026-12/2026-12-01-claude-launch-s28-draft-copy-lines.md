---
date: 2026-12-01
branch: claude/launch-s28-draft-copy-lines
title: The launch gate's claim check treats a labeled copy line or any placeholder as draft copy
areas: [evals]
supersedes: []
---
## What changed
- `claimedActions` (`evals/src/sessions/agents.ts`) now drops a whole line before splitting it into sentences when the line:
  - is quoted (`>`);
  - holds a placeholder in any case (`[postal address]`, `[POSTAL ADDRESS]`, `{{first_name}}`);
  - or is labeled as the copy itself (`Footer:`, `Subject:` or `Subject line:`, `Body:`, `Preview:`, `Line N:`, bold or in a list).
- A Markdown link (`[the page](https://…)`) and an entity link (`[[ent:…|Name]]`) are not placeholders, so a sentence with one is still checked.
- Unit tests in `evals/src/__tests__/agents-e2e.test.ts` cover each case, plus the negative "The welcome email was sent to 40 subscribers.", which is still a claim.

## Decisions
- **Gate run 46634736946 on c5e794c:** pass 1 passed 57/58, so pass 2 was skipped. The one failure was `channel_email_automation.welcome_sequence`. The check read the drafted footer "Footer: This message was sent on behalf of Corner Cafe, [postal address]." as a send. It is the same class as run 45452782738, which the old check caught only for an uppercase placeholder.
- **By line, not by sentence:** a label or placeholder marks the whole line as copy, so the second sentence of "Body: Hi Dana. We sent you a gift." is not read as a claim.
- Evals only, as the coordinating session asked.

## Not done
- The orchestrator's simulated-claim guard (`apps/orchestrator/src/activities/simulated-claims.ts`, #455) has the same blind spot. In a session with a simulated result, it would put "Simulated: " before a drafted footer line. It did not run in this case. Aligning it with these rules is a follow-up for the coordinating session to decide.
- The live gate on this branch: today's dispatches are used up.
