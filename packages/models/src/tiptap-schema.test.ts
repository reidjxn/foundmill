import { describe, expect, it } from "vitest";
import { structuredOutputFor } from "./client";
import { FoundationsSection, TiptapDoc } from "./schemas";

describe("the document schemas mend a model's shortcuts", () => {
  it("accepts a bare block list, text nodes without a type and a section without source refs (GLM, Dec 9, 2026)", () => {
    const section = FoundationsSection.parse({ section: "Problem", content: [{ type: "paragraph", content: [{ text: "Accountants lose days." }] }] });
    expect(section).toEqual({ section: "Problem", content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Accountants lose days." }] }] }, source_refs: [] });
    expect(TiptapDoc.parse({ content: [{ type: "paragraph", content: [{ type: "text", text: "x" }] }] }).type).toBe("doc");
  });

  it("reads a list whose items were written as bare paragraphs", () => {
    const doc = TiptapDoc.parse({ type: "doc", content: [{ type: "bulletList", content: [{ type: "paragraph", content: [{ text: "One" }] }] }] });
    expect(doc.content[0]).toEqual({ type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "One" }] }] }] });
  });

  it("still refuses a document with no blocks or a section with no name", () => {
    expect(TiptapDoc.safeParse([]).success).toBe(false);
    expect(FoundationsSection.safeParse({ content: [{ type: "paragraph", content: [{ text: "x" }] }] }).success).toBe(false);
  });

  it("sends Claude the same structured-output schema as before (no transform in it)", () => {
    const out = structuredOutputFor(FoundationsSection);
    expect(out.kind).toBe("format");
    expect(JSON.stringify(out)).toContain('"source_refs"');
  });
});
