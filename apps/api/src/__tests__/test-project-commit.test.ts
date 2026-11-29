/**
 * Test projects (0177; Launch S32): Take charge marks the project `is_test` only for an account in TEST_USER_IDS, the
 * production journey test's account. Everyone else's project is a real one, and nothing a founder sends can set it.
 */
import { repos } from "@foundmill/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApiHarness, fakeTemporalClient, type ApiHarness } from "./harness";

let hz: ApiHarness;
beforeAll(async () => {
  hz = await createApiHarness({ prefix: "testproj", temporalClient: fakeTemporalClient() });
}, 120_000);
afterAll(() => hz.close());

async function takeCharge(email: string, listed: boolean): Promise<boolean> {
  const userId = await hz.h.createUser(email);
  hz.deps.env.TEST_USER_IDS = listed ? `00000000-0000-4000-8000-000000000000, ${userId.toUpperCase()}` : undefined;
  const caller = hz.caller({ userId, email });
  await caller.founder.profile.update({ confirmAdult: true, displayName: "Journey", timeCommitment: "full_time", residence: "United States", experience: "first-time", skills: {}, targetMarkets: ["US"], riskAppetite: "medium", budgetMinor: 0 });
  const idea = (await caller.idea.generate({ prompt: "handmade candles sold at weekend markets" })).ideas[0]!;
  const result = await caller.idea.commit({ ideaId: idea.id, name: `Candles ${email}`, archetype: "dtc_physical", gameMode: "personal", kit: { primary: "#1B4FD8", secondary: "#F5C400" } });
  return (await repos.businesses.get(hz.db, result.business.id))!.isTest;
}

describe("idea.commit and TEST_USER_IDS", () => {
  it("marks the project of a listed account as a test project", async () => {
    expect(await takeCharge("journey@test.local", true)).toBe(true);
  });
  it("leaves every other founder's project real", async () => {
    expect(await takeCharge("founder@test.local", false)).toBe(false);
  });
});
