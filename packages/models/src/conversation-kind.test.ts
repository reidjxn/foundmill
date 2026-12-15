import { describe, expect, it } from "vitest";
import { AgentReplyDraft } from "./conversation-schema";

describe("a quick reply's kind", () => {
  it("reads a clear short form as the kind it names and leaves anything else as written", () => {
    const draft = (kind: string) => ({ bubbles: ["Hi."], reaction: "none", quick_replies: [{ id: "a", label: "Ok", say: "Ok", kind, option_id: null, recommended: false }], hand_off: null, refers_to: [] });
    expect(AgentReplyDraft.parse(draft("ack")).quick_replies[0]!.kind).toBe("acknowledge");
    expect(AgentReplyDraft.parse(draft("Hand-off")).quick_replies[0]!.kind).toBe("hand_off");
    expect(AgentReplyDraft.parse(draft("ask")).quick_replies[0]!.kind).toBe("ask");
    expect(AgentReplyDraft.parse(draft("wave")).quick_replies[0]!.kind).toBe("wave");
  });
});
