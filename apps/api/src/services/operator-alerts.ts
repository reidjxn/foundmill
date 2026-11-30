/**
 * Alerts to the operator (Launch S31): the problems a founder must see before their users feel them, emailed to the one
 * operator (`OPERATOR_USER_IDS`) through the gateway's own sender (`operator_alert`, at most one of each kind an hour,
 * counted in Redis by the gateway so every api replica shares it). Checked every minute:
 *
 * - `model_billing`: Anthropic refused to bill the platform key: in this api (packages/models billing state), in the
 *   composer (its /health `modelBilling`) or in an agent session (a `task.blocked` with the platform's billing words).
 * - `platform_spend`: today's platform-key spend (our own metering, an Estimate) above PLATFORM_SPEND_ALERT_USD.
 * - `worker_queues`: the orchestrator's queues stuck for 15 minutes, told by the worker monitor (worker-health.ts).
 *   This check runs here, not in the orchestrator, because a stuck orchestrator cannot report itself.
 *
 * Each email that went is recorded as `operator.alert_sent` on the house project. A failure is logged and the next
 * check tries again; nothing here ever blocks the api.
 */
import { HOUSE_BUSINESS_ID } from "@foundmill/config";
import { repos } from "@foundmill/db";
import { platformBillingRefusal } from "@foundmill/models";
import { type OperatorAlertFacts, type OperatorAlertKind } from "@foundmill/shared";
import { parseOperatorIds } from "@foundmill/shared/reports";
import type { ApiDeps } from "../context";
import { writeEventRow } from "./events";

export const OPERATOR_ALERT_INTERVAL_MS = 60_000;
/** The worker monitor's condition must hold this long before the operator is emailed. */
export const WORKER_ALERT_AFTER_MS = 15 * 60_000;

type Deps = Pick<ApiDeps, "db" | "env" | "log" | "gateway">;

/** The one operator's id, or null when OPERATOR_USER_IDS is empty (nobody is told). */
export const operatorId = (env: Pick<ApiDeps["env"], "OPERATOR_USER_IDS">): string | null => [...parseOperatorIds(env.OPERATOR_USER_IDS)][0] ?? null;

export async function sendOperatorAlert(deps: Deps, alert: OperatorAlertKind, facts: OperatorAlertFacts): Promise<boolean> {
  const userId = operatorId(deps.env);
  if (!userId || !deps.gateway.accountEmail) return false;
  try {
    const answer = await deps.gateway.accountEmail({ kind: "operator_alert", userId, data: { alert, ...facts } });
    if (!answer.sent) {
      if (answer.reason !== "already_sent") deps.log.warn({ alert, reason: answer.reason }, "operator alert not sent");
      return false;
    }
    deps.log.error({ alert, ...facts, simulated: answer.simulated }, "operator alerted");
    await writeEventRow(deps.db, { businessId: HOUSE_BUSINESS_ID, type: "operator.alert_sent", actor: { kind: "system", id: "operator-alerts" }, payload: { alert, simulated: answer.simulated, ...facts } }).catch((err: unknown) =>
      deps.log.warn({ err: (err as Error).message, alert }, "operator alert sent, but its event was not written"),
    );
    return true;
  } catch (err) {
    deps.log.warn({ err: (err as Error).message, alert }, "operator alert failed; the next check tries again");
    return false;
  }
}

/** The composer's billing refusal since `since`, from its /health (null when it cannot be read). */
async function composerRefusal(composerUrl: string, since: Date): Promise<number> {
  try {
    const res = await fetch(`${composerUrl.replace(/\/+$/, "")}/health`, { signal: AbortSignal.timeout(2_000) });
    const body = (await res.json()) as { modelBilling?: { ok?: boolean; lastAt?: string; count?: number } };
    const b = body.modelBilling;
    return b && b.ok === false && b.lastAt && Date.parse(b.lastAt) >= since.getTime() ? (b.count ?? 1) : 0;
  } catch {
    return 0;
  }
}

/** One check of billing and spend (the worker alert comes from the worker monitor). `since` is the previous check. */
export async function checkOperatorAlerts(deps: Deps, since: Date, now: Date = new Date()): Promise<OperatorAlertKind[]> {
  if (!operatorId(deps.env)) return [];
  const sent: OperatorAlertKind[] = [];
  const own = platformBillingRefusal();
  const refusals =
    (own && Date.parse(own.lastAt) >= since.getTime() ? own.count : 0) +
    (await composerRefusal(deps.env.COMPOSER_URL, since)) +
    (await repos.operatorMonitor.platformBillingRefusals(deps.db, since).catch(() => 0));
  if (refusals > 0 && (await sendOperatorAlert(deps, "model_billing", { count: refusals }))) sent.push("model_billing");
  const threshold = deps.env.PLATFORM_SPEND_ALERT_USD;
  if (threshold) {
    const usd = await repos.operatorMonitor.spendTodayUsd(deps.db, now).catch(() => 0);
    if (usd > threshold && (await sendOperatorAlert(deps, "platform_spend", { usd, thresholdUsd: threshold }))) sent.push("platform_spend");
  }
  return sent;
}

/** The worker monitor's `onAlert`: email once the queues have been stuck for 15 minutes. */
export function onWorkerAlert(deps: Deps, now: () => number = Date.now): (since: number) => void {
  return (since) => {
    const stuck = now() - since;
    if (stuck >= WORKER_ALERT_AFTER_MS) void sendOperatorAlert(deps, "worker_queues", { minutes: Math.round(stuck / 60_000) });
  };
}

export function startOperatorAlerts(deps: Deps, intervalMs = OPERATOR_ALERT_INTERVAL_MS): { stop(): void } {
  // A refusal in the minute before boot still counts once.
  let since = new Date(Date.now() - intervalMs);
  let running = false;
  const timer = setInterval(() => {
    if (running) return;
    running = true;
    const now = new Date();
    void checkOperatorAlerts(deps, since, now)
      .catch((err: unknown) => deps.log.warn({ err: (err as Error).message }, "operator alert check failed"))
      .finally(() => {
        since = now;
        running = false;
      });
  }, intervalMs);
  timer.unref?.();
  return { stop: () => clearInterval(timer) };
}
