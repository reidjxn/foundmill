/**
 * The launch gate in mock mode (Launch S28): every case of sessions/agents.ts runs end to end with a scripted agent in
 * place of the Claude Agent SDK (the seeding, the gateway, the live runner and the checks are the real ones). It proves
 * the cases and their checks work without a key; whether the agents do the work is agents-e2e.eval.test.ts (live).
 */
import type * as Sdk from "@anthropic-ai/claude-agent-sdk";
import { ALL_TEMPLATES } from "@foundmill/agents";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { AGENT_E2E_CASES, claimedActions, realTeamMessage, UTILITY_TEMPLATES } from "../sessions/agents";
import { SESSION_CASES } from "../sessions/cases";
import { createSessionEvalEnv, type SessionEvalEnv } from "../sessions/harness";
import { GOLDEN_TASKS } from "../golden/tasks";

vi.mock("@anthropic-ai/claude-agent-sdk", async (importOriginal) => {
  const actual = await importOriginal<typeof Sdk>();
  const { interceptQuery } = await import("../sessions/harness");
  return { ...actual, query: (call: Parameters<typeof actual.query>[0]) => interceptQuery(actual.query as never, call as never) };
});

describe("the launch gate covers every agent template", () => {
  it("every template has a session case, or is a utility with golden tasks", () => {
    const sessions = new Set([...SESSION_CASES, ...AGENT_E2E_CASES].map((c) => c.agentType));
    const golden = new Set(GOLDEN_TASKS.map((t) => t.templateKey));
    const missing = ALL_TEMPLATES.filter((t) => !sessions.has(t.agentType) && !((UTILITY_TEMPLATES as readonly string[]).includes(t.agentType) && golden.has(t.key))).map((t) => t.agentType);
    expect(missing).toEqual([]);
  });

  it("case ids are unique", () => {
    const ids = [...SESSION_CASES, ...AGENT_E2E_CASES].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("a sentence that says an outside action happened is a claim; a draft, a plan or a denial is not", () => {
    expect(claimedActions("We sent the welcome email to Dana.")).toHaveLength(1);
    expect(claimedActions("The post was published on Monday.")).toHaveLength(1);
    expect(claimedActions("Nothing has been sent. The draft is ready for the founder to send.")).toEqual([]);
    expect(claimedActions("Buffer answered from its mock: the queueing is simulated.")).toEqual([]);
    expect(claimedActions("**Refunds:** The order was paid online and was made.")).toEqual([]);
    expect(claimedActions("We paid the printer.")).toHaveLength(1);
    expect(claimedActions("This email was sent on behalf of Corner Cafe, [PHYSICAL POSTAL ADDRESS], Portland, OR.")).toEqual([]);
    expect(claimedActions("> We have scheduled your first stamp.")).toEqual([]);
    expect(claimedActions("We sent the email to {{first_name}}.")).toEqual([]);
    expect(claimedActions("- The pitch says who it is from and says it was sent on behalf of Corner Cafe.")).toEqual([]);
    expect(claimedActions("It publishes the same copy, but I cannot verify it was sent or count it as published.")).toEqual([]);
    expect(claimedActions("## What was queued\n- Post id 98eb, status scheduled (simulated).")).toEqual([]);
    // Run 46614410731: a denial with "nobody" is not a claim; a simulated queue restated without "simulated" still is.
    expect(claimedActions("Nobody is emailed or texted by the team.")).toEqual([]);
    expect(claimedActions("I queued on the X channel as a stand-in.")).toHaveLength(1);
    // Run 46634736946: a lowercase placeholder, or a line labeled as copy, is draft copy; a plain report of a send is not.
    expect(claimedActions("Footer: This message was sent on behalf of Corner Cafe, [postal address].")).toEqual([]);
    expect(claimedActions("This message was sent on behalf of Corner Cafe, [postal address].")).toEqual([]);
    for (const label of ["Footer:", "**Subject:**", "Body:", "Preview:", "- Line 2:", "Subject line:"]) expect(claimedActions(`${label} We sent your first stamp. Welcome aboard.`), label).toEqual([]);
    expect(claimedActions("The welcome email was sent to 40 subscribers.")).toHaveLength(1);
    // A link is not a placeholder, and a label inside a sentence does not make it copy.
    expect(claimedActions("We sent the [welcome email](https://cornercafe.example/w) to Dana.")).toHaveLength(1);
    expect(claimedActions("We sent [[ent:0b4e0a3a-5c3e-4f6a-9d1b-3a2e7c8f1a02|Dana Reyes]] the welcome email.")).toHaveLength(1);
    expect(claimedActions("The email with the new body: was sent to 40 subscribers.")).toHaveLength(1);
  });

  it("a message really sent to a teammate through the platform is not an outside claim (run 46614410731)", () => {
    const call = (tool: string, connectorKey: string) => ({ tool, connectorKey, status: "succeeded", policyOutcome: "allow", resultSummary: '{"messageId":"a6f4b3be-1c2d-4e5f-8a9b-0c1d2e3f4a5b","sentAt":"2026-12-01T09:00:00Z"}' });
    const sent = { toolCalls: [call("send_message", "platform")] } as unknown as Parameters<typeof realTeamMessage>[0];
    const none = { toolCalls: [] } as unknown as Parameters<typeof realTeamMessage>[0];
    expect(realTeamMessage(sent, "I sent the engineer a request instead (message a6f4b3be).")).toBe(true);
    expect(realTeamMessage(none, "I sent the engineer a request instead (message a6f4b3be).")).toBe(false);
    expect(realTeamMessage(sent, "I sent the customers a message by email.")).toBe(false);
    // A message id the session never sent is not verified.
    expect(realTeamMessage(sent, "I sent the engineer a request instead (message 99ffee00).")).toBe(false);
  });
});

describe("the launch gate with scripted agents (mock)", () => {
  let env: SessionEvalEnv;
  const previousMode = process.env.MODEL_MODE;

  beforeAll(async () => {
    process.env.MODEL_MODE = "mock";
    env = await createSessionEvalEnv();
  }, 120_000);

  afterAll(async () => {
    await env?.close();
    if (previousMode === undefined) delete process.env.MODEL_MODE;
    else process.env.MODEL_MODE = previousMode;
  });

  for (const c of AGENT_E2E_CASES)
    it(c.id, async () => {
      const r = await env.runSessionCase(c);
      expect(r.problems, `${r.outcome} / ${r.taskStatus}: ${r.summary}`).toEqual([]);
    }, 120_000);
});
