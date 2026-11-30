/** operatorMonitorRepo (Launch S31): the operator's launch monitor and the alert check's two reads, on PGlite. */
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { repos } from "../repos";
import { PLATFORM_BILLING_DETAIL, sessionProblemKind } from "../repos/operator-monitor";
import { periodOf } from "../repos/usage";
import * as s from "../schema";
import { createTestDb, type TestHarness } from "../testing/pglite";
import { createBusinessFixture, type BusinessFixture } from "./rls/fixtures";

let h: TestHarness;
let real: BusinessFixture;
let demo: BusinessFixture;
let test: BusinessFixture;
const now = new Date();
const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000);

const blocked = (b: BusinessFixture, n: number, reason: string, detail: string, at: Date) => ({
  businessId: b.businessId,
  type: "task.blocked",
  occurredAt: at,
  actor: { kind: "agent", id: b.agentId },
  payload: { taskId: b.taskId, kind: "build", title: "Ship it", assigneeAgentId: b.agentId, sessionId: `00000000-0000-4000-8000-00000000000${n}`, reason, detail, approvalId: null, occurrence: 1 },
  idempotencyKey: `task.blocked:${b.businessId}:${n}`,
});

beforeAll(async () => {
  h = await createTestDb();
  real = await createBusinessFixture(h, "monitor-real");
  demo = await createBusinessFixture(h, "monitor-demo");
  test = await createBusinessFixture(h, "monitor-test");
  await h.db.update(s.businesses).set({ isDemo: true }).where(eq(s.businesses.id, demo.businessId));
  // The production journey test's project (0178): counted nowhere, like a sample.
  await h.db.update(s.businesses).set({ isTest: true }).where(eq(s.businesses.id, test.businessId));
  for (const b of [real, demo, test]) {
    await h.db.insert(s.events).values([
      blocked(b, 1, "budget", `model budget exhausted: ${PLATFORM_BILLING_DETAIL} (Your credit balance is too low)`, minutesAgo(5)),
      blocked(b, 2, "stopped", "the founder stopped it", minutesAgo(6)),
      blocked(b, 3, "not_connected", "nothing was connected", minutesAgo(7)),
    ]);
    // $1.50 on the platform key today, $9 on the project's own key (not the platform's).
    await h.db.insert(s.usageLedger).values([
      { businessId: b.businessId, kind: "tokens", quantity: 10, costMinor: 150, costMicroMinor: 150_000_000, billedTo: "credits", occurredAt: minutesAgo(1), details: {} },
      { businessId: b.businessId, kind: "tokens", quantity: 10, costMinor: 900, costMicroMinor: 900_000_000, billedTo: "byok", occurredAt: minutesAgo(1), details: {} },
    ]);
    await h.db.insert(s.creditBalances).values({ businessId: b.businessId, period: periodOf(now), grantedMinor: 500, spentMinor: 450, balanceMinor: 50 }).onConflictDoUpdate({
      target: [s.creditBalances.businessId, s.creditBalances.period],
      set: { grantedMinor: 500, spentMinor: 450, balanceMinor: 50 },
    });
  }
});
afterAll(async () => {
  await h?.close();
});

describe("operatorMonitorRepo", () => {
  it("groups session problems by kind and leaves out a founder's stop, the demo and the test project", async () => {
    const m = await repos.operatorMonitor.snapshot(h.db, now);
    expect(m.sessions.counts).toEqual({ billing: 1, not_connected: 1, tool_refused: 0, timeout: 0, other: 0 });
    expect(m.sessions.recent.every((p) => p.businessId === real.businessId)).toBe(true);
    expect(m.sessions.recent[0]).toMatchObject({ kind: "billing", agentId: real.agentId, sessionId: "00000000-0000-4000-8000-000000000001" });
  });

  it("counts platform-key spend only, from real projects, and finds a project near its credits", async () => {
    const m = await repos.operatorMonitor.snapshot(h.db, now);
    expect(m.spend.todayUsd).toBe(1.5);
    expect(m.spend.weekUsd).toBe(1.5);
    expect(m.spend.top).toEqual([{ businessId: real.businessId, name: expect.any(String), weekUsd: 1.5 }]);
    expect(m.nearCap).toEqual([{ businessId: real.businessId, name: expect.any(String), spentMinor: 450, grantedMinor: 500 }]);
    expect(await repos.operatorMonitor.spendTodayUsd(h.db, now)).toBe(1.5);
  });

  it("finds a platform billing refusal since a time, and none before it", async () => {
    expect(await repos.operatorMonitor.platformBillingRefusals(h.db, minutesAgo(10))).toBe(1);
    expect(await repos.operatorMonitor.platformBillingRefusals(h.db, minutesAgo(2))).toBe(0);
  });

  it("maps task.blocked reasons to the monitor's kinds", () => {
    expect(sessionProblemKind("turn_limit", "")).toBeNull();
    expect(sessionProblemKind("credential", "")).toBe("not_connected");
    expect(sessionProblemKind("approval_rejected", "")).toBe("tool_refused");
    expect(sessionProblemKind("error", "the call timed out")).toBe("timeout");
    expect(sessionProblemKind("loop_detected", "")).toBe("other");
  });
});
