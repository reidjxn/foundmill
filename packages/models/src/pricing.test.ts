import { describe, expect, it } from "vitest";
import { BATCH_DISCOUNT, MODEL_PRICING, PRICING_AS_OF, PRICING_LABEL, WEB_SEARCH_FEE_MICRO_MINOR, addUsage, estimateTokens, usageForLedger, meter, meterWebSearch, sumMeters } from "./pricing";
import { GLM_FULL_MODEL, MODELS } from "./routing";

const usage = (inputTokens: number, outputTokens: number, cacheCreationInputTokens = 0, cacheReadInputTokens = 0) => ({ inputTokens, outputTokens, cacheCreationInputTokens, cacheReadInputTokens });

describe("pricing and metering (BUILD §10.4)", () => {
  it("has a price for every routed model and labels everything an estimate", () => {
    for (const id of Object.values(MODELS)) {
      expect(MODEL_PRICING[id].inputPerMTok).toBeGreaterThan(0);
      expect(MODEL_PRICING[id].outputPerMTok).toBeGreaterThan(MODEL_PRICING[id].inputPerMTok);
    }
    expect(meter(usage(1, 1), MODELS.haiku).label).toBe(PRICING_LABEL);
  });

  it("meters a web search as its tokens plus $10 per 1,000 searches (pricing page, Nov 16, 2026)", () => {
    const u = usage(2_000, 100);
    const m = meterWebSearch(u, MODELS.sonnet, 1);
    expect(WEB_SEARCH_FEE_MICRO_MINOR).toBe(1_000_000);
    expect(m.costMicroMinor).toBe(meter(u, MODELS.sonnet).costMicroMinor + 1_000_000);
    expect(m.breakdown.webSearch).toBe(1);
    expect(m.label).toBe(PRICING_LABEL);
    expect(meterWebSearch(u, MODELS.sonnet, 0).costMicroMinor).toBe(meter(u, MODELS.sonnet).costMicroMinor);
  });

  it("meters a million tokens of Opus exactly", () => {
    const m = meter(usage(1_000_000, 1_000_000), MODELS.opus);
    expect(m.costMinor).toBe(2400); // $4 + $20 in cents
    expect(m.costMinorInt).toBe(2400);
    expect(m.costMicroMinor).toBe(2_400_000_000);
    expect(m.breakdown).toEqual({ input: 400, output: 2000, cacheWrite: 0, cacheRead: 0 });
    expect(m.currency).toBe("USD");
    expect(m.batch).toBe(false);
  });

  it("keeps sub-cent calls exact in micro-minor units and rounds the integer form", () => {
    const m = meter(usage(500, 0), MODELS.haiku); // Haiku 5.5: $0.10/MTok → 500 tokens = 0.005 cents
    expect(m.costMinor).toBeCloseTo(0.005, 9);
    expect(m.costMicroMinor).toBe(5_000);
    expect(m.costMinorInt).toBe(0);
    const rounded = meter(usage(0, 11_000), MODELS.haiku); // 11,000 * $0.50/MTok = 0.55 cents → 1
    expect(rounded.costMinorInt).toBe(1);
  });

  it("prices cache writes and reads at their own rates", () => {
    const m = meter(usage(0, 0, 1_000_000, 1_000_000), MODELS.opus);
    expect(m.breakdown.cacheWrite).toBe(500); // $5/MTok
    expect(m.breakdown.cacheRead).toBe(20); // $0.20/MTok
    expect(m.costMinor).toBe(520);
  });

  it("applies the batch discount only when asked", () => {
    const full = meter(usage(0, 1_000_000), MODELS.sonnet);
    const batch = meter(usage(0, 1_000_000), MODELS.sonnet, { batch: true });
    expect(full.costMinor).toBe(1000);
    expect(batch.costMinor).toBe(1000 * BATCH_DISCOUNT);
    expect(batch.batch).toBe(true);
  });

  it("ignores negative or non-finite token counts", () => {
    const m = meter({ inputTokens: -5, outputTokens: Number.NaN, cacheCreationInputTokens: 0, cacheReadInputTokens: 0 }, MODELS.haiku);
    expect(m.costMicroMinor).toBe(0);
  });

  it("sums meters without rounding until the end", () => {
    const parts = Array.from({ length: 10 }, () => meter(usage(5_000, 0), MODELS.haiku)); // 10 × 0.05 cents (Haiku 5.5)
    const total = sumMeters(parts, MODELS.haiku);
    expect(total.costMicroMinor).toBe(500_000);
    expect(total.costMinor).toBeCloseTo(0.5, 9);
    expect(total.costMinorInt).toBe(1);
    expect(parts.reduce((acc, p) => acc + p.costMinorInt, 0)).toBe(0); // per-row rounding would have lost it
  });

  it("adds usage and estimates tokens at ~4 chars/token", () => {
    expect(addUsage(usage(1, 2, 3, 4), usage(10, 20, 30, 40))).toEqual(usage(11, 22, 33, 44));
    expect(estimateTokens("")).toBe(0);
    expect(estimateTokens("abcd")).toBe(1);
    expect(estimateTokens("a".repeat(401))).toBe(101);
  });
});

describe("usageForLedger (WP-09 T1)", () => {
  it("counts every token in quantity and keeps the four figures", () => {
    expect(usageForLedger({ inputTokens: 10, outputTokens: 5, cacheCreationInputTokens: 3, cacheReadInputTokens: 2 })).toEqual({
      quantity: 20,
      tokens: { input: 10, output: 5, cacheRead: 2, cacheWrite: 3 },
    });
  });
});

describe("the price table (WP-09 T4, list prices on PRICING_AS_OF, USD per million tokens)", () => {
  it("matches the table", () => {
    expect(PRICING_AS_OF).toBe("2026-12-14");
    const card = (id: string) => (({ inputPerMTok, outputPerMTok, cacheWritePerMTok, cacheReadPerMTok }) => [inputPerMTok, outputPerMTok, cacheWritePerMTok, cacheReadPerMTok])(MODEL_PRICING[id as keyof typeof MODEL_PRICING]);
    expect(card(MODELS.opus)).toEqual([4, 20, 5, 0.2]);
    expect(card(MODELS.sonnet)).toEqual([2, 10, 2.5, 0.1]);
    expect(card(MODELS.haiku)).toEqual([0.1, 0.5, 0.125, 0.01]);
    expect(card(MODELS.glm)).toEqual([0.15, 0.5, 0.15, 0.03]);
    expect(card(GLM_FULL_MODEL)).toEqual([1.4, 4.4, 1.4, 0.26]);
    expect(MODEL_PRICING[MODELS.haiku].longPrompt).toEqual({ overTokens: 100_000, inputPerMTok: 0.5, outputPerMTok: 2.5, cacheWritePerMTok: 0.625, cacheReadPerMTok: 0.05 });
    expect(MODEL_PRICING[MODELS.opus].longPrompt).toBeUndefined();
    expect(MODEL_PRICING[MODELS.sonnet].longPrompt).toBeUndefined();
  });

  it("Sonnet cache reads meter at $0.10 per million", () => {
    expect(meter(usage(0, 0, 0, 1_000_000), MODELS.sonnet).costMinor).toBe(10);
  });

  it("a Haiku prompt over 100,000 tokens (input, cache reads and cache writes together) is priced at the long card", () => {
    // 100,000 prompt tokens: the base card. Input 60k + cache read 30k + cache write 10k.
    const at = meter(usage(60_000, 1_000_000, 10_000, 30_000), MODELS.haiku);
    expect(at.breakdown).toEqual({ input: 0.6, output: 50, cacheWrite: 0.125, cacheRead: 0.03 });
    // One token more: every component at the long card.
    const over = meter(usage(60_001, 1_000_000, 10_000, 30_000), MODELS.haiku);
    expect(over.breakdown.output).toBe(250);
    expect(over.breakdown.cacheWrite).toBe(0.625);
    expect(over.breakdown.cacheRead).toBeCloseTo(0.15, 6);
    // The batch discount still applies on the long card.
    expect(meter(usage(60_001, 1_000_000, 10_000, 30_000), MODELS.haiku, { batch: true }).breakdown.output).toBe(125);
  });
});

