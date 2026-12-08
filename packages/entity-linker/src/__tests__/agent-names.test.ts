import { describe, expect, it } from "vitest";
import { linkAgentNames, mendAgentNames } from "../agent-names";

const ENTRIES = [
  { id: "ag-1", kind: "agent", name: "Priya Natarajan" },
  { id: "ag-2", kind: "agent", name: "Nadia Haugen" },
  { id: "ag-3", kind: "agent", name: "Juno Park" },
  { id: "ag-4", kind: "agent", name: "Juno Adeyemi" },
  { id: "c-1", kind: "customer", name: "Haugen Bakery", aliases: ["Haugen's"] },
];

describe("linkAgentNames", () => {
  it("links a full agent name written without markup", () => {
    expect(linkAgentNames("Priya Natarajan drafted it.", ENTRIES)).toBe("[[ent:ag-1|Priya Natarajan]] drafted it.");
  });

  it("expands a first name to the full linked name", () => {
    expect(linkAgentNames("Priya will send it Friday.", ENTRIES)).toBe("[[ent:ag-1|Priya Natarajan]] will send it Friday.");
  });

  it("fixes markup that carries a shortened name and leaves correct markup alone", () => {
    expect(linkAgentNames("[[ent:ag-1|Priya]] and [[ent:ag-2|Nadia Haugen]]", ENTRIES)).toBe("[[ent:ag-1|Priya Natarajan]] and [[ent:ag-2|Nadia Haugen]]");
  });

  it("does not touch a part another entity is called by, a part two agents share, or a word inside another word", () => {
    expect(linkAgentNames("Haugen Bakery ordered; Juno replied; Priyanka called.", ENTRIES)).toBe("Haugen Bakery ordered; Juno replied; Priyanka called.");
  });

  it("writes the full name as plain text in the subject", () => {
    expect(linkAgentNames("Priya needs your approval", ENTRIES, { plain: true })).toBe("Priya Natarajan needs your approval");
  });

  it("leaves text with no agents alone", () => {
    expect(linkAgentNames("Nothing to see.", [{ id: "c", kind: "customer", name: "Acme" }])).toBe("Nothing to see.");
  });
});

describe("mendAgentNames", () => {
  it("mends the subject, the body and every option line", () => {
    const note = {
      subject: "Priya needs a yes",
      body_md: "Priya Natarajan wants to send the offer.",
      decision: { options: [{ id: "a", label: "Let Priya send it", consequence: "Priya sends it today.", because: "Nadia checked it." }] },
    };
    expect(mendAgentNames(note, ENTRIES)).toEqual({
      subject: "Priya Natarajan needs a yes",
      body_md: "[[ent:ag-1|Priya Natarajan]] wants to send the offer.",
      decision: { options: [{ id: "a", label: "Let [[ent:ag-1|Priya Natarajan]] send it", consequence: "[[ent:ag-1|Priya Natarajan]] sends it today.", because: "[[ent:ag-2|Nadia Haugen]] checked it." }] },
    });
  });
});
