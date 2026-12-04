---
date: 2026-12-04
branch: claude/hopeful-lovelace-b3bi14
title: Hosted browser - a press on Send, a picked option and an uploaded file get the recipient checks
areas: [connectors, gateway]
supersedes: []
---
## What changed
This closes the three gaps left by the Nov 30 fix (`docs/log/2026-11/2026-11-30-claude-hopeful-lovelace-b3bi14-browser-recipient-checks.md`), at the launch coordinator's request.

- **New connector hook, `stepRecipients`** (`packages/connectors/src/contract.ts`). It tells the gateway what a step reaches that its arguments do not name. The hosted browser implements it, and so do the five typed-website slots.
  - **A press that may send** (an outward or unrecognized click) returns the values of its form's fields and the text around the button. A button in no form returns every field on the page.
  - **A picked option** returns the option's label and the value it stands for, often an address.
  - **An uploaded file** returns its text, if it is text.
- **The page snapshot** now keeps each field's current value and a select's choices (`page-script.ts`, the mock). The value is never kept for a password, a card or a code field. Neither is given to the agent; the page's text already showed the values.
- **The gateway** (`apps/gateway/src/pipeline.ts`) checks a file's text like typed arguments: suppression and untrusted origin. It checks recipients the site already holds against the suppression list. If the hook throws, the step is refused.
- **Uploads:** `projectFile` now says where a file came from. A file from untrusted content (an email attachment, a page download) is never attached.
- **The mock** has a compose page (`/messages/new`) with a prefilled To field, a customer picker, a file field and Send.
- **Tests** (`apps/gateway/src/__tests__/browser.test.ts`), each in augmented, assisted and automated mode:
  - Send is refused when the form's recipient is suppressed, and pressed for anyone else.
  - An option picked by name is refused when its address is suppressed, and runs otherwise.
  - A file whose text holds a planted or suppressed address is refused, a file from outside is never attached, and a clean file runs.

## Decisions
- **Recipients the site already holds get the suppression check only.**
  - Every page read is untrusted content. So an address a site shows (a reply's To, a saved contact) is always "first seen in untrusted content", and the untrusted check would refuse every reply.
  - This matches the API tools, where a reply by thread id or a contact id names no address and gets no untrusted check.
  - A planted address still has to enter through a typed field or a file, and both get both checks.
- **The rule for uploads, the simplest safe one:** an agent attaches only a file the founder uploaded or the team made, never one from untrusted content. A text file's addresses get the same checks as typed text, and a binary file is attached as it is.
  - Uploads are not wired in production yet (`projectFile` is unset, so every `upload_file` is refused as unavailable). The rule is in place for when a file store with an origin exists.
- **A press classified reversible (Save, Add) is not checked.** Saving a record is not contact. A Send that the classifier reads as reversible is a classifier problem, not a gap here.

## Not done
- A binary file (a spreadsheet, a PDF) is attached without its contents being read.
- Recipients drawn outside the form and beyond the 400 characters of text around the button are not read.
- The project file store with an origin does not exist yet. When it does, `projectFile` in the gateway's browser host reads it.
