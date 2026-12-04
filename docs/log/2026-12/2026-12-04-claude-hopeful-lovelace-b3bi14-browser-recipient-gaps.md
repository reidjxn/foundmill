---
date: 2026-12-04
branch: claude/hopeful-lovelace-b3bi14
title: Hosted browser - a press, a picked option and an uploaded file get the recipient checks
areas: [connectors, gateway, db]
supersedes: []
---
## What changed
This closes the three gaps left by the Nov 30 fix (`docs/log/2026-11/2026-11-30-claude-hopeful-lovelace-b3bi14-browser-recipient-checks.md`), at the launch coordinator's request. A security review found six more bypasses in the first version; all are fixed here.

- **New connector hook, `stepRecipients`** (`packages/connectors/src/contract.ts`). It tells the gateway what a step reaches that its arguments do not name. The hosted browser implements it, and so do the five typed-website slots.
- **Read from the live page, not the snapshot.** A new driver call, `reach`, runs the page function `reachOf` (`page-script.ts`) on the page as it is now.
  - **A press** (any click that is not a read, so "Add to sequence" and "Next" too) reads the text of its form or section, every field value there, and addresses kept in attributes (a recipient chip's title or data). Field values include hidden inputs and the selected option's value, but never a password, card or code field.
  - **A picked option** is resolved by its real label, the same way the driver picks it, to its label and value.
  - None of this is shown to the agent.
- **The press is re-checked when it happens.** The set of emails and phones that was checked travels with the press (`expect.recipients`). The driver reads them again just before pressing, and refuses (409) if anyone new is there, for example a To that the site's own script filled in after the check.
- **The gateway** (`apps/gateway/src/pipeline.ts`) checks the step's reach:
  - The text of a file the team made gets the same checks as typed arguments: suppression and untrusted origin.
  - Recipients the site already holds, and a founder's own file, are checked against the suppression list.
  - If reading the reach throws, the step is refused.
  - The suppression check is now one query for any number of addresses (`repos.channels.anySuppressed`).
- **Uploads.** `projectFile` now says where a file came from. The handler attaches exactly the bytes the check read (no second fetch). It refuses a file from untrusted content (an email attachment, a page download), and a file that is not plain text: a spreadsheet, a PDF, invalid UTF-8, or over 2 MB. UTF-16 text with its byte-order mark is read.
- **A choice that is not on the list** is refused before anything is picked.
- **The mock** has a compose page (`/messages/new`) with a prefilled To, a customer picker, a file field, Send and "Add to sequence", and a reply page (`/messages/reply`) whose To is a hidden field. A control (`siteSets`) sets a field the way a site's own script would.
- **Tests.**
  - `apps/gateway/src/__tests__/browser.test.ts`, each in augmented, assisted and automated mode:
    - Send to a suppressed or an ordinary To;
    - "Add to sequence", a hidden To, and a To set after the read;
    - an option picked by name, and one not on the list;
    - team files with a planted address, a suppressed address, UTF-16 text and a spreadsheet;
    - a founder's file;
    - a file from outside.
  - `browser.test.ts` in connectors: the press-time re-check, `fileText` and `recipientsIn`.

## Decisions
- **Recipients the site already holds get the suppression check only.**
  - Every page read is untrusted content. So an address a site shows (a reply's To, a saved contact) is always "first seen in untrusted content", and the untrusted check would refuse every reply.
  - This matches the API tools, where a reply by thread id or a contact id names no address and gets no untrusted check.
  - A planted address still has to enter through a typed field or a team-made file, and both get both checks.
- **A founder's own file gets the suppression check only, for the same reason.** Their customer list holds people who first wrote in by email.
- **The rule for uploads, the simplest safe one.**
  - An agent attaches only a plain text file that the founder uploaded or the team made, and every address in it is checked first.
  - Anything the checks cannot read in full (a spreadsheet, a PDF, an image, over 2 MB) is never attached; the founder attaches it.
  - Uploads are not wired in production yet (`projectFile` is unset). The rule is in place for when a file store with an origin exists.
- **A press now reads its whole form or section, so a press near a suppressed contact is refused.** For example, an icon button on a CRM list that shows a suppressed contact. This was accepted as failing closed.
- **A reach that cannot be read is refused under `untrusted-recipient`.** The reason the agent sees is not exact for this case, and a separate policy for it was not worth adding.

## Not done
- Contacts chosen by ticking rows, then "Email selected" outside any form, are read only from the text around the press.
- The project file store with an origin does not exist yet. When it does, `projectFile` in the gateway's browser host reads it.
