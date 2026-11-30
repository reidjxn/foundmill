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

A second review found that the first version denied ordinary steps. Every page read is untrusted, so an address the agent had typed was recorded as untrusted once the page showed it again, and the next fill of it was refused. The site's own links, and dates or ZIP codes read as phone numbers, were refused the same way. So, on a website:
- **What counts as a recipient:** only an email or a phone number.
- **The untrusted check:** it applies to emails only.
- **Addresses the agent typed:** an email the agent typed in a step that passed is remembered for 12 hours, in-process. The register keeps what it saw for 12 hours too. On another replica it is forgotten, and the next fill of it is refused (fails closed).

A third pass added two more cases:
- **The founders' own sign-in addresses** (owners and admins) are never treated as planted. They are looked up only when a website step types an email.
- **Phone numbers** with ten or more digits are checked against untrusted content again. This matters on a texting site the founder adds as a website. A date or a ZIP+4 has fewer digits, so it is not checked.

Tests cover:
- a fill, a read back, then the same fill again;
- a link or a date the page showed;
- a founder's own address seen before it was typed (runs);
- a phone number first seen in untrusted content (refused).

## Judgment calls
- **Contact is not set on every outward step.** Browser steps run with no approval in every mode (founder, Nov 23, 2026). Marking outward steps as contact would make augmented mode ask again (`augmented-ask-external`). So contact is set only when a check fails, and a deny beats any ask.
- **The check is on the address in the arguments.** In a browser flow the address arrives in the `fill` that types it, not in the click on Send. Checking every write step's arguments catches it where it enters the page.
- **The policies are unchanged.** `10-recipients.cedar` and its test of a tool that contacts nobody stay as they are. The fix is only in what the gateway tells the policies.
- **Known gaps, left for later:**
  - A press on Send carries only a ref, so an address that is already on the page (a contact saved in the founder's CRM) is not checked.
  - The contents of an uploaded file are not scanned.
  - An option picked by name is not resolved to its address.

  Closing these means reading the stored snapshot's form and its nearby text in `stepHints`.
- **Suppression is broad.** A suppressed address typed into a field that sends nothing (a note that the person unsubscribed) is refused too. This was accepted as fail-closed.
- **No new daily cap.** The browser has its own rate limits (`BROWSER_RATE_LIMITS`). The per-project mail cap applies to Foundmill's own sending, not to a third-party site, and this change does not add a cap.
