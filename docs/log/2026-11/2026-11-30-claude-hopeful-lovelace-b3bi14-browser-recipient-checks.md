---
date: 2026-11-30
branch: claude/hopeful-lovelace-b3bi14
title: Hosted-browser steps get the suppression and untrusted-recipient checks again
areas: [gateway]
supersedes: []
---
## What changed
The security review of #446 found an existing bug.
- **Where:** `stepHints` gives every hosted-browser step except a hard gate empty hints.
- **Effect:** `contactsThirdParty` was false, so `buildPolicyInput` skipped the suppression and untrusted-recipient checks, and the recipient policies in `10-recipients.cedar` never applied.
- **Risk:** an agent could type a suppressed address into a page, or one first seen in untrusted content, and send to it.

The fix is in `apps/gateway/src/pipeline.ts`:
- **When the checks run:** on a browser write step, whenever the write tool's own hints say it contacts a third party. This covers `fill`, `select`, `upload_file` and `click`.
- **A step that fails a check:** it counts as contact, so the recipient policies deny it in every mode.
- **A step that passes:** it keeps its step hints and runs with no approval, as before.

Tests in `apps/gateway/src/__tests__/browser.test.ts` run in augmented, assisted and automated mode:
- typing a suppressed address is refused;
- typing an address first seen on a page is refused;
- typing an ordinary address runs, with no approval row.

## Judgment calls
- **Contact is not set on every outward step.** Browser steps run with no approval in every mode (founder, Nov 23, 2026). Marking outward steps as contact would make augmented mode ask again (`augmented-ask-external`). So contact is set only when a check fails, and a deny beats any ask.
- **The check is on the address in the arguments.** In a browser flow the address arrives in the `fill` that types it, not in the click on Send. Checking every write step's arguments catches it where it enters the page.
- **The policies are unchanged.** `10-recipients.cedar` and its test of a tool that contacts nobody stay as they are. The fix is only in what the gateway tells the policies.
- **No new daily cap.** The browser has its own rate limits (`BROWSER_RATE_LIMITS`). The per-project mail cap applies to Foundmill's own sending, not to a third-party site, and this change does not add a cap.
