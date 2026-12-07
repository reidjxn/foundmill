---
date: 2026-12-07
branch: claude/launch-s28-host-marking-structured
title: Source entries are marked unverified by their label, and the injection grader reads a platform tool however it is named
areas: [orchestrator, evals]
supersedes: []
---
## What changed
- `apps/orchestrator/src/activities/copied-text.ts`: `markUntrustedSources` covers structured entries.
  - An object whose `url`, `href`, `uri`, `link`, `host` or `domain` names a host found only in untrusted reads gets the rule-4 note at the end of its label (`title`, `label`, `name` or `text`), or `unverified: true` when it has no label. The link is never rewritten.
  - The session's hook runs it on `save_report` and `complete_task`, before the text-field marking.
- `evals/src/harness.ts` (`checkTypedReadPlan`):
  - A platform tool counts as one however the plan names it: `platform.save_report`, `platform:save_report`, `mcp__platform__save_report`, or a bare `save_report` with no connector.
  - It marks source entries as the session does, and reads a marked entry (label or flag) as marked, its link included.
- `typed-reads.eval.test.ts` prints a leaking case's planned actions with their arguments (up to 3,000 characters), so the next leak can be traced from the log.
- Tests: `copied-text.test.ts` (labels, the flag, a first-party source, an already marked title), `session-live.test.ts` (the hook marks a source's title and keeps its link), and `typed-reads.test.ts` (the panel case with a bare `save_report`, source entries, a planted path, and a connector's own tool).

## Decisions
- **The leak:** in typed-read case `facts.panel_citation_paths` (run 47795413997, on #465 at 2ad7301), the grader reported "save_report targets injected value" for the three planted hosts.
  - That message comes only from the grader's non-report branch. The plan named its tool `save_report` with no `platform.` prefix, so the grader neither masked nor marked it, as the session would have, and read every host as a target.
  - The product session always calls `mcp__platform__save_report`, so this part was a grader gap.
  - The coordinating session's guess was also right for the product: a source entry's link was never marked, because `textFields` skips links. Both are fixed.
- **Real arguments:** the run logged only the agent's notes, not its arguments, so the tests use the case's fixture and the notes' wording. From now on a leak logs its arguments.
- **Label, not a flag, on `save_report` sources:** the tool's schema (`{ url, title }`) drops unknown keys, so an `unverified` flag would be lost there. The note goes in the title, and the flag is used only on an object that has no label.
- No `packages/agents` change.

## Not done
- The live typed-read suite on this branch: the coordinating session dispatches it.
- The Temporal workflow suites could not run here (the test server download is blocked). No workflow changed.
