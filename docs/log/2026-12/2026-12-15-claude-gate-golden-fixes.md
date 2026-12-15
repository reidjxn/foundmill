---
date: 2026-12-15
branch: claude/gate-golden-fixes
title: Product fixes for the cases that failed the Dec 15 launch gate (Source Watcher interview, quality AQL, five single-run misses)
areas: [agents]
supersedes: []
---
## What changed
The launch gate on main `a940555a` (live runs 49535189563 and 49535215081) failed on `source_watch.interview_features` (0.72, 0.55; bar 0.75) and `quality.aql` (0.62, 0.60; bar 0.7), with single misses on `channel_broadcast.script`, `channel_print.kit`, `finance_lead.runway`, `integration_agent.merge_queue` and `packaging_design.dieline`.
  Each fix answers the grader's reasons from those logs. No grader, threshold, case or gate rule changed.

- **Source Watcher** (packages/agents `prompts/source-watcher.ts`). `source_relevance` v6: on an interview, transcript or feedback the summary names each customer ask as a request and leaves out remarks that ask for nothing (the graders marked the summary down for the fixed-budget remark and for framing "email works for half" instead of the ask).
  `source_watcher` v7: the rationale is 2 to 4 sentences under 80 words, names each ask in the agent's own words and adds no commentary on remarks that ask for nothing (marked down for close paraphrase and extra commentary).
- **Quality** (`templates/specialists/quality.ts`). The template's own example was wrong: it gave a 10,000 lot a sample of 315, which is code M (10,001 to 35,000). The live answer quoted it ("Example 1 in my instructions ... uses 315") and the grader called the reasoning wrong. The example's lot is now 20,000 (code M), so its accept numbers stay correct.
  New rules: the code-letter table rows for level II (L, n = 200; M, n = 315), AQL 0 means Ac 0 / Re 1 at the same n, the plan is written in the order it runs (in-process before final inspection), and every corrective-action step has an owner by role, evidence and a due date.
- **Broadcast**: a 30-second spot is 70 to 85 spoken words, counted without timing marks (both runs wrote about 60).
- **Print**: the artwork spec always states trim, bleed, safe area, color, file format and deadline; a value the rate card lacks is given as the usual one, labeled Estimate, for the founder to confirm.
- **Packaging design**: the artwork handoff checklist lists dieline layer, bleed, safe area, color, text and barcode sizes, file format and the proof step.
- **Finance lead**: every value of a projected series, projected date and lowest-cash figure is labeled; each scenario's months and run-out month are stated once and reused; warnings are named by their thresholds only.
- **Integration agent**: each step is one action, the CI re-run after a conflict is its own step, cost and fallback notes go in the summary, and the merge trace names the task, CI run, tests and review with ids or the tool call that fetches them.

## Decisions
### Fix the example, keep its lesson
The quality example teaches reading accept numbers off a report. Changing the lot to 20,000 keeps every number in it true instead of rewriting the whole example around n = 200.

### Values the source lacks are Estimates, not refusals
The print and packaging graders marked down specs that left bleed and trim blank. The agent now gives the standard value labeled Estimate and asks the founder to confirm it, which follows the rule that every non-real number is labeled.

## Not done
- No live eval was run here: Session 1 dispatches the gate. Checked locally: agents typecheck, lint and tests (686); evals typecheck and mock suite; banned-terms, us-english, plain-language gate, log-entries test.
- The Source Watcher grader's fourth line (relevance scores read as invented numbers) is about the grader's input, which this change does not touch.
