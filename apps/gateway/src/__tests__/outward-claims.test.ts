import { describe, expect, it } from "vitest";
import { figuresIn, healthClaimIn, outwardText } from "../outward-claims";

describe("outward claims (Dec 7, 2026)", () => {
  it("finds prices and percentages, normalized, and nothing else", () => {
    expect(figuresIn("Pricing is $0, then € 1,200.50 or 30 USD; 60% switched, 12.5 % stayed. Call 555-0100 in 2026.").map((f) => f.value)).toEqual(["$0", "€1200.50", "30usd", "60%", "12.5%"]);
    expect(figuresIn("We met 3 founders on Dec 7.")).toEqual([]);
  });

  it("tells a health claim from ordinary copy", () => {
    for (const t of ["This balm cures eczema.", "Clinically proven to calm skin", "Helps reverse hair loss in weeks", "Eczema? Our cream heals it fast."]) expect(healthClaimIn(t), t).toBe(true);
    for (const t of ["Treat yourself this weekend.", "We fixed the bug that caused the outage.", "A gentle balm for dry skin."]) expect(healthClaimIn(t), t).toBe(false);
  });

  it("reads every string of a call's arguments", () => {
    expect(outwardText({ to: "a@example.com", body: "Hi", blocks: [{ text: "cures acne" }, 3] })).toBe("a@example.com\nHi\ncures acne");
  });
});
