---
date: 2026-11-29
branch: claude/launch-s31-monitoring
title: Launch monitor at /operator/monitor and email alerts to the operator
areas: [db, api, gateway, shared, events, web, e2e]
supersedes: []
---
## What changed
- `packages/db` `repos.operatorMonitor` is read-only SQL with the service role. It joins `real_businesses`, so sample and test projects (0178 `is_test`) count nowhere.
- It reads sign-ups today and in 7 days, the waitlist, active projects and the north star this week and last (the nightly `north_star` query).
- It also reads failed or blocked sessions in the last 24 hours by reason, platform-key spend today and in 7 days, the top 10 projects by spend and projects at 80% or more of this month's credits.
- `apps/api` `operator.monitor` (`operatorProcedure`, NOT_FOUND for everyone outside `OPERATOR_USER_IDS`) adds this api's own billing-refusal state and the spend threshold.
- `apps/web` `/operator/monitor`: the platform key's state, eight figures (spend marked Estimate), the session problems table with a link to the agent's History tab, top spenders and projects near their credits. Desktop, refreshes every minute. Playwright: `e2e/operator-monitor.spec.ts`.
- Alerts: `apps/api` `services/operator-alerts.ts` checks every minute and emails the operator through the gateway's `operator_alert` kind of `POST /v1/notify/email` (`apps/gateway` `notify-account-email.ts`, words in `packages/shared` `operatorAlertEmail`). Three kinds: `model_billing`, `platform_spend` and `worker_queues`.
- `model_billing` fires on the first billing refusal on the platform key seen in this api, in the composer's /health or in a `task.blocked` with the orchestrator's platform billing words.
- `platform_spend` fires when today's platform-key spend passes `PLATFORM_SPEND_ALERT_USD`.
- `worker_queues` fires when the worker monitor has seen stuck queues for 15 minutes.
- The gateway allows each kind once an hour across replicas (`pn:op-alert:<kind>`). Each email that goes is recorded as `operator.alert_sent` on the house project.
- Founder setup: set `PLATFORM_SPEND_ALERT_USD` on the **api**, for example `50` during the invite phase. `OPERATOR_USER_IDS` on the api must hold the founder's account id (it already does for /operator/reports).

## Decisions
### The alert check runs in the api, not in an orchestrator schedule
The orchestrator cannot report its own stuck queues, and the api already watches them every minute (`monitorWorker`). The spend variable therefore goes on the api, not the orchestrator. Session 1 agreed.
### Billing refusals are read from what already exists
Agent sessions already write `task.blocked` with reason `budget` and "the platform's Anthropic account refused the call for billing". The api and the composer already hold the refusal in memory and show it on /health. No orchestrator, agent prompt or template changed. Anthropic's Admin API was not used: it has no balance endpoint and would need a new admin key (Session 1: skip it).
### The gateway trusts the api for who the operator is
The api sends the operator's user id from its own `OPERATOR_USER_IDS`, and only the api may ask for `operator_alert`. The words are fixed per kind and carry numbers only: the schema refuses free text. A compromised api could at worst send one fixed alert to a signed-up person once an hour per kind. Checking `OPERATOR_USER_IDS` again on the gateway would have added a second setup step.
### Alerts skip the per-address count and the projects' headroom
An alert matters most on a busy day, so it never waits for the projects' mail room. Its own limit is once an hour per kind, and Foundmill's daily ceiling still applies. Suppression still applies.
### Session problems by reason
Each `task.blocked` reason maps to one group:
- `budget` → billing;
- `not_connected` and `credential` → not connected;
- `approval_rejected` → tool refused;
- `awaiting_approval`, or a detail that says it timed out → timeout;
- anything else → other.
A founder's stop and a turn-limit checkpoint are not problems.
### Spend
Spend is the platform key's own (`billed_to = 'credits'`) from the ledger of real projects. It also counts drafting before a project (`account_usage`) and the live idea box. It is our own metering, so it is labeled Estimate. Near cap reads both the project's own credits and its owner's included credits (0164).
### No push
Push exists, but only per project and per notification kind, for members' phones. An operator kind would touch the mobile app's routing, so this change sends email only. Session 1 agreed.

## Not done
- No daily summary (Session 1: skip).
- The session link opens the project's agent History tab. The operator sees it only on a project they belong to; the session id is shown for log search.
- Sign-ups count every new account, including test accounts.
