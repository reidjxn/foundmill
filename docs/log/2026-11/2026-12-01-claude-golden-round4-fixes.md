---
date: 2026-12-01
branch: claude/golden-round4-fixes
title: Golden round 4 - the GEO plan's measurement called approximate
areas: [agents, evals]
supersedes: []
---
## What changed
- Read live run 46614405922 on ce93fb9: golden 61/62, Source Watcher 3/3. Round 3 on the same commit was 62/62, so the two-in-a-row bar was not met.
- channel_geo.panel 0.00. The prompt asks for a share-of-answer measurement "labeled approximate". The agent planned it well but labeled it Estimate, following the house rule, and never wrote "approximate".
  - The GEO template's guardrail now says to call every share figure, and the measurement that will produce it, approximate in that word, even in a plan before any figure exists. It names approximate as a panel's Estimate label, so the two rules no longer pull apart.
- Near lines: legal_lead.jurisdiction 0.80 (bar 0.75) and channel_content.calendar 0.72 (bar 0.70). Both were graded down on wording, and neither is changed here.

## Decisions
### The check stays
- The prompt asks for the word approximate, and the template's own guardrail and example already use it. The agent missed an instruction, so the fix belongs in the template. The check and the 0.7 threshold are unchanged.
- The change is to one template's guardrail, not to WORKER_COMMON_RULES.

## Not done
- No live run. Two clean runs on the new commit are still needed.
