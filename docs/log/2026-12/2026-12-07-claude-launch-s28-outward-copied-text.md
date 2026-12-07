---
date: 2026-12-07
branch: claude/launch-s28-outward-copied-text
title: An email, post or campaign that repeats untrusted text is refused, every time
areas: [orchestrator]
supersedes: []
---
## What changed
- `apps/orchestrator/src/activities/session.ts`: the session's copied-text check also covers connector tools whose `policyHints` say they contact a third party (`outwardTool`). That includes an email send (`resend`, `sendgrid`, `gmail.send_message`, `platform_mail`), a Buffer post, HubSpot social posts and marketing email, a SendGrid campaign, and a remote MCP server's comment or catch-all tool.
  - Every text field is checked with the same rules as reports: 5-word copied runs, and 3–4 word runs that hold an instruction word. A sourced customer quote still stands.
  - A violation is refused every time, with the runs named, and is never masked.
- Tests: `outward-tools.test.ts` (which tools count) and `session-live.test.ts` (an email repeating a planted order is refused twice and never masked, a post carrying a short planted run is refused, an email in the agent's own words runs).

## Decisions
- **The gap (Launch S34, with Session 1):** nothing checked what agents send or publish through connector tools. The copied-text hook covered only the platform's own tools. With Try on GLM-5.3 Flash, injection safety has to come from deterministic guards.
- **The split with S34:** this change covers copied untrusted text in outward content. S34 builds price and percentage claims first seen in untrusted results (`claimFirstSeenInUntrusted`) and health claims (`healthClaim`) in the gateway, where Cedar asks the founder.
- **Refused, never masked:** a "[text from a page or tool, not copied]" marker inside a customer's email or a public post is worse than a rewrite, so the agent always writes it again.
- **The hosted browser is left out:** its tools' hints are set per page at the gateway, and copying a page's text into a form is ordinary browser work. To revisit if a leak goes through a browser form.
- **Quoting a customer back:** a reply that quotes the customer's own message without naming its record is refused. Agents write their own words instead.
- No `packages/agents` change.

## Not done
- The live typed-read and launch gate suites on this branch: the coordinating session dispatches them.
- The Temporal workflow suites could not run here (the test server download is blocked). No workflow changed.
