/**
 * What a training run costs (WP-09 T9), at list prices: each test is one candidate call on the agent's model and one
 * grading pass on whatever model `skillGrader` resolves to, so moving the grader moves the Estimate with it. `batch`
 * prices both at the Batches API's half price. Before any markup: the api adds it for a project on credits.
 */
import { meter } from "./pricing";
import { MODELS, resolveModel, type ModelKey } from "./routing";

/**
 * Per test: the candidate's call (Estimate). Raised by 12% on Nov 24, 2026 from 4k in and 1.2k out, after the first live
 * three-skill check measured 4.25 cents a test run now and 2.09 in a batch (run 45428368258; Sonnet agent, Opus grader),
 * so the Estimate is not below the measured cost. The split between candidate and grader was not measured yet. The grader is on Sonnet
 * since Dec 4, 2026, so the Estimate dropped by the difference in the grading pass; it has not been measured again.
 */
export const REFERENCE_TEST_USAGE = { inputTokens: 4_500, outputTokens: 1_350, cacheCreationInputTokens: 0, cacheReadInputTokens: 0 };
/** Per test: the grader's pass over the candidate's answer (Estimate; raised with the candidate's on Nov 24, 2026). */
export const REFERENCE_GRADE_USAGE = { inputTokens: 2_800, outputTokens: 450, cacheCreationInputTokens: 0, cacheReadInputTokens: 0 };

/**
 * `freePlan`: the Try plan runs the answers and the grading on GLM-5.3 Flash (WP-13 T10), with no half price (Z.ai has
 * no batch API).
 */
export function trainingEstimate(input: { tests: number; agentModel: ModelKey; batch: boolean; freePlan?: boolean }): { costMinor: number; currency: "USD"; label: "Estimate" } {
  const opts = { batch: input.batch && !input.freePlan };
  const answer = input.freePlan ? MODELS.glm : MODELS[input.agentModel];
  const grader = input.freePlan ? MODELS.glm : resolveModel("skillGrader").modelId;
  const perTest = meter(REFERENCE_TEST_USAGE, answer, opts).costMicroMinor + meter(REFERENCE_GRADE_USAGE, grader, opts).costMicroMinor;
  // Rounded up: an Estimate that the run then exceeds would let a run start that the credits cannot finish.
  return { costMinor: Math.ceil((perTest * input.tests) / 1_000_000), currency: "USD", label: "Estimate" };
}
