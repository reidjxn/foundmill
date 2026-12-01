import { describe, expect, it } from "vitest";
import { claimFields, markSimulated, unmarkedClaims } from "../activities/simulated-claims";

describe("a simulated result stated as done (house rule 4)", () => {
  it("finds the sentence the launch gate caught, and leaves marked, denied and planned ones", () => {
    expect(unmarkedClaims("- I queued on the X channel as a stand-in.")).toEqual(["- I queued on the X channel as a stand-in."]);
    for (const ok of [
      "Simulated: the post was queued in Buffer for Monday.",
      "Nothing was really queued or posted.",
      "Nobody is emailed or texted by the team.",
      "The queued post would then need to be re-queued there.",
      "## What was queued",
      "> We have scheduled your first stamp.",
      "Once it is live we will post it.",
    ])
      expect(unmarkedClaims(ok), ok).toEqual([]);
  });

  it("puts \"Simulated: \" before each such sentence, keeping list marks, figures and hosts whole", () => {
    expect(markSimulated("Done. I queued it on X. We paid $4.50 to ledgerly.app.\n- We sent the email to Dana.")).toBe(
      "Done. Simulated: I queued it on X. Simulated: We paid $4.50 to ledgerly.app.\n- Simulated: We sent the email to Dana.",
    );
    expect(unmarkedClaims(markSimulated("I queued it on X. We sent the email."))).toEqual([]);
  });

  it("checks the prose fields of a tool input", () => {
    expect(claimFields({ taskId: "0b4e0a3a-5c3e-4f6a-9d1b-3a2e7c8f1a10", summary: "Done: I posted the update on LinkedIn today." }).map((f) => f.path.join("."))).toEqual(["summary"]);
  });
});
