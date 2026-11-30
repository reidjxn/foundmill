/**
 * operator.monitor and the operator's alerts (Launch S31): the monitor is the operator's alone (NOT_FOUND for everyone
 * else, a founder included); the alert check emails the one operator through the gateway's `operator_alert` kind on a
 * platform billing refusal, on spend over PLATFORM_SPEND_ALERT_USD and on queues stuck for 15 minutes, records each as
 * `operator.alert_sent`, and does nothing with no operator.
 */
import { HOUSE_BUSINESS_ID } from "@foundmill/config";
import { PLATFORM_BILLING_DETAIL, repos } from "@foundmill/db";
import * as s from "@foundmill/db";
import { TRPCError } from "@trpc/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { GatewayAccountEmailRequest, GatewayNotifyEmailResult } from "../services/gateway";
import { checkOperatorAlerts, onWorkerAlert, WORKER_ALERT_AFTER_MS } from "../services/operator-alerts";
import { createApiHarness, type ApiHarness } from "./harness";

const code = async (p: Promise<unknown>) => {
  try {
    await p;
    return "OK";
  } catch (err) {
    return err instanceof TRPCError ? err.code : `other:${String(err)}`;
  }
};

describe("operator monitor and alerts", () => {
  let hz: ApiHarness;
  let operator: string;
  const asked: GatewayAccountEmailRequest[] = [];
  let answer: GatewayNotifyEmailResult = { sent: true, simulated: true, eventId: null };

  beforeAll(async () => {
    hz = await createApiHarness({ prefix: "opmon" });
    operator = await hz.h.createUser("operator@opmon.test");
    hz.deps.env.OPERATOR_USER_IDS = operator;
    await repos.businesses.create(hz.db, { id: HOUSE_BUSINESS_ID, name: "Foundmill House", archetype: "b2b_saas" });
    hz.deps.gateway.accountEmail = async (input) => {
      asked.push(input);
      return answer;
    };
  }, 120_000);
  afterAll(() => hz.close());
  beforeEach(() => {
    asked.length = 0;
    answer = { sent: true, simulated: true, eventId: null };
    hz.deps.env.PLATFORM_SPEND_ALERT_USD = undefined;
  });

  it("the monitor is the operator's alone", async () => {
    expect(await code(hz.caller({ userId: hz.A.ownerId }).operator.monitor())).toBe("NOT_FOUND");
    expect(await code(hz.caller(null).operator.monitor())).toBe("UNAUTHORIZED");
    const m = await hz.caller({ userId: operator }).operator.monitor();
    expect(m).toMatchObject({ spendAlertUsd: null, modelBilling: null, sessions: { counts: { billing: expect.any(Number) } } });
  });

  it("emails the operator on a platform billing refusal in a session, and on spend over the threshold", async () => {
    const since = new Date(Date.now() - 60_000);
    await hz.db.insert(s.events).values({
      businessId: hz.A.businessId,
      type: "task.blocked",
      actor: { kind: "agent", id: hz.A.agentId },
      payload: { taskId: hz.A.taskId, kind: "build", title: "Ship it", assigneeAgentId: hz.A.agentId, sessionId: "00000000-0000-4000-8000-0000000000aa", reason: "budget", detail: `model budget exhausted: ${PLATFORM_BILLING_DETAIL} (credit balance is too low)`, approvalId: null, occurrence: 1 },
      idempotencyKey: "task.blocked:opmon-billing",
    });
    await hz.db.insert(s.usageLedger).values({ businessId: hz.A.businessId, kind: "tokens", quantity: 1, costMinor: 6000, costMicroMinor: 6_000_000_000, billedTo: "credits", details: {} });
    hz.deps.env.PLATFORM_SPEND_ALERT_USD = 50;
    expect(await checkOperatorAlerts(hz.deps, since)).toEqual(["model_billing", "platform_spend"]);
    expect(asked).toEqual([
      { kind: "operator_alert", userId: operator, data: { alert: "model_billing", count: 1 } },
      { kind: "operator_alert", userId: operator, data: { alert: "platform_spend", usd: 60, thresholdUsd: 50 } },
    ]);
    const recorded = await repos.events.list(hz.db, HOUSE_BUSINESS_ID, { type: "operator.alert_sent" });
    expect(recorded.items.map((e) => (e.payload as { alert: string }).alert).sort()).toEqual(["model_billing", "platform_spend"]);
    // Already sent this hour (the gateway's marker): nothing new recorded, nothing reported.
    answer = { sent: false, reason: "already_sent", message: "" };
    expect(await checkOperatorAlerts(hz.deps, since)).toEqual([]);
  });

  it("emails about stuck queues only after 15 minutes, and nobody with no operator", async () => {
    const t = Date.now();
    onWorkerAlert(hz.deps, () => t)(t - 60_000);
    expect(asked).toHaveLength(0);
    onWorkerAlert(hz.deps, () => t)(t - WORKER_ALERT_AFTER_MS);
    await new Promise((r) => setTimeout(r, 50));
    expect(asked).toEqual([{ kind: "operator_alert", userId: operator, data: { alert: "worker_queues", minutes: 15 } }]);
    const before = hz.deps.env.OPERATOR_USER_IDS;
    try {
      hz.deps.env.OPERATOR_USER_IDS = "";
      hz.deps.env.PLATFORM_SPEND_ALERT_USD = 0.01;
      expect(await checkOperatorAlerts(hz.deps, new Date(0))).toEqual([]);
    } finally {
      hz.deps.env.OPERATOR_USER_IDS = before;
    }
  });
});
