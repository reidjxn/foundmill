import { describe, expect, it } from "vitest";
import { enforceModelFunding, type ModelFunding } from "./free-plan";
import { MockModelClient } from "./mock";
import { WEB_SEARCH_USD_PER_SEARCH } from "./pricing";
import { GLM_FULL_MODEL, MODELS, resolveModel, type RouteKey } from "./routing";
import type { ModelClient, UsageEvent } from "./types";

const fundingBy = (map: Record<string, ModelFunding>) => async (a?: { businessId?: string }) => map[a?.businessId ?? "none"] ?? "free_plan";
const ask = (businessId?: string, route: RouteKey = "conversation") => ({ route, attribution: businessId ? { businessId, kind: "x" } : undefined, messages: [{ role: "user" as const, content: "x" }] });

describe("who pays decides the model (WP-13)", () => {
  const funding = fundingBy({ free: "free_plan", pro: "paid_plan", own: "own_key" });

  it("runs every free call on the free-plan client on GLM-5.3 Flash, a signed-out visitor's too, and a paid plan's as routed on Anthropic (founder, Dec 4, 2026)", async () => {
    const anthropic: UsageEvent[] = [];
    const glm: UsageEvent[] = [];
    const client = enforceModelFunding(new MockModelClient({ onUsage: (e) => void anthropic.push(e) }), funding, { freePlan: new MockModelClient({ onUsage: (e) => void glm.push(e) }) });
    await client.complete(ask("free", "ideation"));
    await client.complete(ask(undefined, "founderTitle"));
    await client.complete(ask("free", "quarantinedReader"));
    await client.complete(ask("pro", "planCompiler"));
    expect(glm.map((e) => [e.route, e.model])).toEqual([["ideation", MODELS.glm], ["founderTitle", MODELS.glm], ["quarantinedReader", GLM_FULL_MODEL]]);
    expect(anthropic.map((e) => [e.route, e.model])).toEqual([["planCompiler", MODELS.opus]]);
  });

  it("refuses a live free call when there is no free-plan client, never moving it to Anthropic; a mock client serves it on GLM", async () => {
    const sent: unknown[] = [];
    const live = { mode: "live" as const, complete: async (r: unknown) => void sent.push(r) } as unknown as ModelClient;
    await expect(enforceModelFunding(live, funding).complete(ask("free"))).rejects.toMatchObject({ code: "not_funded", reason: "free_unavailable" });
    expect(sent).toHaveLength(0);
    const events: UsageEvent[] = [];
    await enforceModelFunding(new MockModelClient({ onUsage: (e) => void events.push(e) }), funding).complete(ask("free"));
    expect(events.map((e) => e.model)).toEqual([MODELS.glm]);
  });

  it("refuses a free batch on a live free-plan client (Z.ai has no batch API) before anything is sent", async () => {
    const live = { mode: "live" as const, complete: async () => ({}) } as unknown as ModelClient;
    const client = enforceModelFunding(new MockModelClient(), funding, { freePlan: live });
    await expect(client.submitBatch!([{ customId: "a", request: ask("free") }])).rejects.toMatchObject({ reason: "free_batch" });
  });

  it("refuses, before anything is spent, a business on its own key", async () => {
    const events: UsageEvent[] = [];
    const client = enforceModelFunding(new MockModelClient({ onUsage: (e) => void events.push(e) }), funding);
    await expect(client.complete(ask("own"))).rejects.toMatchObject({ code: "not_funded", reason: "own_key_route" });
    expect(events).toHaveLength(0);
  });

  it("searches the web for a free account on Haiku 5.5, metered at its tokens and the per-search fee, and as routed on a paid plan (founder: search on every plan)", async () => {
    const events: UsageEvent[] = [];
    const client = enforceModelFunding(new MockModelClient({ onUsage: (e) => void events.push(e) }), funding);
    const free = await client.searchWeb!({ query: "compostable cups wholesale", limit: 3, attribution: { businessId: "free", kind: "x" } });
    await client.searchWeb!({ query: "compostable cups wholesale", limit: 3, attribution: { businessId: "pro", kind: "x" } });
    expect(events.map((e) => [e.route, e.model])).toEqual([["webSearch", MODELS.haiku], ["webSearch", resolveModel("webSearch").modelId]]);
    expect(free.cost.modelId).toBe(MODELS.haiku);
    expect(free.cost.breakdown.webSearch).toBe(WEB_SEARCH_USD_PER_SEARCH * 100);
  });
});

describe("the month's free-plan cap (WP-13 T6)", () => {
  it("refuses a free call and a free search while the cap is held, with its message, before anything is spent; a paid plan never asks", async () => {
    const events: UsageEvent[] = [];
    let asked = 0;
    const freeCap = async () => {
      asked += 1;
      return { state: "held" as const, heldMessage: "Foundmill's included AI is used up for this month! It is back on Dec 1. To keep going now, connect your own Anthropic key." };
    };
    const client = enforceModelFunding(new MockModelClient({ onUsage: (e) => void events.push(e) }), fundingBy({ free: "free_plan", pro: "paid_plan" }), { freeCap });
    await expect(client.complete(ask("free"))).rejects.toMatchObject({ code: "not_funded", reason: "free_cap", message: expect.stringContaining("back on Dec 1") });
    await expect(client.searchWeb!({ query: "q", limit: 1, attribution: { businessId: "free", kind: "x" } })).rejects.toMatchObject({ reason: "free_cap" });
    expect(events).toHaveLength(0);
    asked = 0;
    await client.complete(ask("pro"));
    expect([asked, events.length]).toEqual([0, 1]);
  });
});
