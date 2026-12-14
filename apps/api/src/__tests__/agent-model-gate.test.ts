/**
 * WP-13 T7: the model dialog by who pays. On the free plan the founder chooses Haiku 5.5 or GLM-5.3 Flash; Opus and
 * Sonnet come back gated (`upgrade_or_own_key`) and `agent.model.set` refuses them, keeping the stored choice.
 */
import { repos } from "@foundmill/db";
import { GLM_FULL_MODEL } from "@foundmill/models";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApiHarness, fakeTemporalClient, type ApiHarness } from "./harness";

describe("agent.model by plan (WP-13 T7)", () => {
  let hz: ApiHarness;
  beforeAll(async () => {
    hz = await createApiHarness({ prefix: "modelgate", temporalClient: fakeTemporalClient() });
  }, 120_000);
  afterAll(() => hz.close());

  const compare = async (agentId: string) => {
    const { businessId, ownerId } = hz.A;
    const c = await hz.caller({ userId: ownerId }).agent.model.compare({ businessId, agentId });
    return { ...c, gates: Object.fromEntries(c.options.map((o) => [o.modelKey, (o as { gate?: string }).gate ?? null])) };
  };
  const hire = (name: string, modelKey: "opus" | "sonnet" | "haiku") => repos.agents.create(hz.db, hz.A.businessId, { name, agentType: "backend_engineer", modelKey });

  it("free plan: only GLM is open, Opus, Sonnet and Haiku are gated, and a stored Opus is kept with GLM in use (founder, Dec 4, 2026)", async () => {
    await repos.businesses.update(hz.db, hz.A.businessId, { planTier: "free", modelBilling: "credits" });
    const a = await hire("Stored Opus", "opus");
    const c = await compare(a.id);
    expect(c.gates).toEqual({ opus: "upgrade_or_own_key", sonnet: "upgrade_or_own_key", haiku: "upgrade_or_own_key", glm: null });
    // Try is GLM-only: the stored Opus waits for an upgrade, and the sessions run on full GLM-5.3 meanwhile (Dec 14, 2026),
    // so the GLM wage is an Estimate on that model.
    expect(c).toMatchObject({ current: "opus", inUse: "glm" });
    expect(c.options.find((o) => o.modelKey === "glm")?.modelId).toBe(GLM_FULL_MODEL);
  });

  it("free plan: setting Opus, Sonnet or Haiku is refused and changes nothing; GLM is set, with no retest", async () => {
    const { businessId, ownerId } = hz.A;
    const owner = hz.caller({ userId: ownerId });
    const a = await hire("Free chooser", "sonnet");
    await expect(owner.agent.model.set({ businessId, agentId: a.id, modelKey: "opus" })).rejects.toMatchObject({ message: expect.stringMatching(/paid plan, or connect your own Anthropic key/) });
    expect((await repos.agents.get(hz.db, businessId, a.id)).modelKey).toBe("sonnet");

    const glm = await owner.agent.model.set({ businessId, agentId: a.id, modelKey: "glm" });
    expect(glm).toMatchObject({ updated: [a.id], retests: [] });
    expect((await repos.agents.get(hz.db, businessId, a.id)).modelKey).toBe("glm");
    expect(await compare(a.id)).toMatchObject({ current: "glm", inUse: "glm" });
    await expect(owner.agent.model.set({ businessId, agentId: a.id, modelKey: "haiku" })).rejects.toMatchObject({ message: expect.stringMatching(/runs on GLM-5.3 Flash/) });
    expect((await repos.agents.get(hz.db, businessId, a.id)).modelKey).toBe("glm");
  });

  it("a paid plan has every option open, GLM included", async () => {
    await repos.businesses.update(hz.db, hz.A.businessId, { planTier: "pro", modelBilling: "credits" });
    const a = await hire("Paid chooser", "haiku");
    expect((await compare(a.id)).gates).toEqual({ opus: null, sonnet: null, haiku: null, glm: null });
    expect((await hz.caller({ userId: hz.A.ownerId }).agent.model.set({ businessId: hz.A.businessId, agentId: a.id, modelKey: "opus" })).updated).toEqual([a.id]);
  });

  it("an own Anthropic key opens every Claude model and is not offered GLM, which runs on Foundmill's key", async () => {
    await repos.businesses.update(hz.db, hz.A.businessId, { planTier: "free", modelBilling: "byok" });
    const a = await hire("Own key", "haiku");
    const c = await compare(a.id);
    expect(c.gates).toEqual({ opus: null, sonnet: null, haiku: null });
    expect(c.inUse).toBe("haiku");
    await expect(hz.caller({ userId: hz.A.ownerId }).agent.model.set({ businessId: hz.A.businessId, agentId: a.id, modelKey: "glm" })).rejects.toMatchObject({ message: expect.stringMatching(/own Anthropic key/) });
    expect((await hz.caller({ userId: hz.A.ownerId }).agent.model.set({ businessId: hz.A.businessId, agentId: a.id, modelKey: "sonnet" })).updated).toEqual([a.id]);
  });
});
