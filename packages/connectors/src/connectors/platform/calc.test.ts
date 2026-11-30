import { describe, expect, it } from "vitest";
import { calculate } from "./calc";

describe("calculate (the platform's arithmetic)", () => {
  it("works out sums, products, parentheses and a leading minus exactly", () => {
    expect(calculate("(1.10 + 0.46 + 0.18 + 0.35) * 5000 + 1850")).toBe(12300);
    expect(calculate("0.1 + 0.2")).toBe(0.3);
    expect(calculate("1850 / 10,000")).toBe(0.185);
    expect(calculate("-(2 - 5) * 3")).toBe(9);
    expect(calculate("38 * (1 - 0.029) - 0.30")).toBe(36.598);
  });

  it("refuses anything that is not plain arithmetic, and a division by zero", () => {
    expect(() => calculate("2 +")).toThrow(/ends too soon/);
    expect(() => calculate("(2 + 3")).toThrow(/not closed/);
    expect(() => calculate("4 / 0")).toThrow(/divides by zero/);
    expect(() => calculate("2 ** 3")).toThrow(/unexpected/);
    expect(() => calculate("process.exit()")).toThrow(/unexpected/);
  });
});
