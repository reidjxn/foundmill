import { describe, expect, it } from "vitest";
import { meter } from "./pricing";
import { MODELS, resolveModel } from "./routing";
import { REFERENCE_GRADE_USAGE, REFERENCE_TEST_USAGE, trainingEstimate } from "./training-estimate";

describe("trainingEstimate (WP-09 T9)", () => {
  it("prices each test as the candidate on the agent's model plus a grade on the grader's routed model, rounded up", () => {
    const perTest = meter(REFERENCE_TEST_USAGE, MODELS.sonnet).costMicroMinor + meter(REFERENCE_GRADE_USAGE, resolveModel("skillGrader").modelId).costMicroMinor;
    expect(trainingEstimate({ tests: 10, agentModel: "sonnet", batch: false })).toEqual({ costMinor: Math.ceil((perTest * 10) / 1_000_000), currency: "USD", label: "Estimate" });
    expect(trainingEstimate({ tests: 0, agentModel: "opus", batch: false }).costMinor).toBe(0);
  });
  it("prices a Try check on GLM-5.3 Flash for both the answer and the grade, with no half price (WP-13 T10)", () => {
    const perTest = meter(REFERENCE_TEST_USAGE, MODELS.glm).costMicroMinor + meter(REFERENCE_GRADE_USAGE, MODELS.glm).costMicroMinor;
    expect(trainingEstimate({ tests: 10, agentModel: "opus", batch: true, freePlan: true }).costMinor).toBe(Math.ceil((perTest * 10) / 1_000_000));
  });

  it("prices a batch at about half", () => {
    const now = trainingEstimate({ tests: 40, agentModel: "opus", batch: false }).costMinor;
    const batch = trainingEstimate({ tests: 40, agentModel: "opus", batch: true }).costMinor;
    expect(Math.abs(batch - now / 2)).toBeLessThanOrEqual(1);
  });
  it("is not below the first measured live run (run 45428368258: 36 tests on Sonnet, 152.9 cents now, 75.1 in a batch)", () => {
    // That run graded on Opus. The grader moved to Sonnet (founder, Dec 4, 2026), so the Estimate is compared with the run's
    // own grader priced back in: the candidate's part must still cover what was measured.
    const opusGraderExtra = (batch: boolean) =>
      (36 * (meter(REFERENCE_GRADE_USAGE, MODELS.opus, { batch }).costMicroMinor - meter(REFERENCE_GRADE_USAGE, resolveModel("skillGrader").modelId, { batch }).costMicroMinor)) / 1_000_000;
    expect(trainingEstimate({ tests: 36, agentModel: "sonnet", batch: false }).costMinor + opusGraderExtra(false)).toBeGreaterThanOrEqual(153);
    expect(trainingEstimate({ tests: 36, agentModel: "sonnet", batch: true }).costMinor + opusGraderExtra(true)).toBeGreaterThanOrEqual(76);
  });
});
