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
- **Read from the live page, not the snapshot.** A new driver call, `reach`, runs the page function `reachOf` (`page-script.ts`) on the page as it is now. It returns every email and phone in full, worked out inside the page, plus the box's text cut to 20,000 characters. The gateway checks exactly that list, so a long page cannot push an address past the cut, and the two parsers cannot disagree.
  - **A press** that could send reads its form, including fields tied to it from outside. With no form it reads its dialog, else the whole page: a compose screen with no form can keep its To anywhere on it.
    - Recipients come from field values and from the attributes that carry addresses: `mailto:` (with cc and bcc), `tel:` and `sms:` links, `title`, `aria-label` and contact `data-*` attributes.
    - Field values include hidden inputs and the selected option's value. Emails are read from every field, whatever its name ("Gift card recipient"). Phones are never read from a password, card or code field.
    - More than 5,000 recipients cannot all be checked. The step is then refused at the check and again at the press, never run half-checked.
    - The box's text adds emails only, and drawings (SVG) and styles are skipped. So a clock, an order number or a chart is never read as a phone, and a live page does not stop every press.
  - **A picked option** is resolved by its label, the same way the driver picks it (the label attribute, else the option's text), to its label and value.
  - None of this is shown to the agent.
- **The press is re-checked when it happens.** The set of emails and phones that was checked travels with the press (`expect.recipients`). The driver reads them again just before pressing, and refuses (409) if anyone new is there, for example a To that the site's own script filled in after the check.
  - Each check is kept by the read, the tool and the exact arguments, and is used once by its own step.
  - A live press with no check is refused, so two steps in flight cannot share or skip one.
- **Phones keep their leading "+"** as the gateway normalizes them, so the suppression hash matches.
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
    - "Next page" running, and "Add to sequence" refused, on a page that shows a suppressed person;
    - team files with a planted address, a suppressed address, UTF-16 text and a spreadsheet;
    - a founder's file;
    - a file from outside.
  - `browser.test.ts` in connectors: the press-time re-check, `fileText` and `recipientsIn`.
  - `page-script.test.ts` (happy-dom, now a dev dependency of connectors) runs `reachOf` on a real DOM:
    - hidden fields, a selected option, a chip, and a password field it must not read;
    - tel: and mailto: links, against a clock, an SVG and a style;
    - a toolbar press whose To is in another section, behind 70,000 characters of text;
    - a compose screen with no form, and a gift-card recipient field;
    - a page with too many addresses to check;
    - a pick by label, and one not on the list.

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
- **Which presses are checked.** Every press is checked except two kinds: a read, and a reversible press whose label only moves around or shows something (Next, Search, Filter, Sort, Close, View) and names nothing that could send (add, enroll, start, save, sequence, campaign). `sendCapable` in the browser connector decides this.
  - "Add to sequence" and "Save" are checked although they read as reversible.
  - A press outside any form reads the whole page. So a press that could send, on a page that shows a suppressed contact, is refused, while moving around that page still works. This was accepted as failing closed.
- **A reach that cannot be read is refused under `untrusted-recipient`.** The reason the agent sees is not exact for this case, and a separate policy for it was not worth adding.

## Not done
- Contacts chosen by ticking rows, then "Email selected" outside any form, are read only from the box around the press.
- A phone shown only as page text (not in a field, a `tel:` link or a contact attribute) is not read.
- A recipient named only by an internal id, with no address on the page, cannot be checked. This is the same as an API reply by id.
- Shadow DOM is not read.
- The project file store with an origin does not exist yet. When it does, `projectFile` in the gateway's browser host reads it.
