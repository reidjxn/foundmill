import { describe, expect, it } from "vitest";
import { markdownToDoc } from "./markdown-doc";
import { FoundationsSection, TiptapDoc } from "./schemas";

describe("markdownToDoc", () => {
  it("builds headings, paragraphs, lists and marks in the schemas' document shape", () => {
    const doc = markdownToDoc("# Problem\n\nAccountants lose **a full day**\neach month.\n\n- Chasing *receipts*\n- Bank statements\n\n1. First\n2. Second");
    expect(doc).toEqual({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Problem" }] },
        { type: "paragraph", content: [{ type: "text", text: "Accountants lose " }, { type: "text", text: "a full day", marks: [{ type: "bold" }] }, { type: "text", text: " each month." }] },
        { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Chasing " }, { type: "text", text: "receipts", marks: [{ type: "italic" }] }] }] }, { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Bank statements" }] }] }] },
        { type: "orderedList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "First" }] }] }, { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Second" }] }] }] },
      ],
    });
    expect(TiptapDoc.safeParse(doc).success).toBe(true);
  });

  it("always builds a document the schema accepts, whatever the markdown (nested and mixed lists, tables, quotes, stray markers)", () => {
    for (const md of ["- a\n  - b\n- c", "Intro\n- a\n- b\nAfter", "## H\n1. x\n- y", "- **bold** item\n\n  continued", "---", "| a | b |\n|---|---|\n| 1 | 2 |", "> quote", "```\ncode\n```", "- ", "**", "* * *"]) {
      expect(TiptapDoc.safeParse(markdownToDoc(md)).success, md).toBe(true);
    }
  });

  it("lets a section's content arrive as markdown, and still refuses an empty one", () => {
    const section = FoundationsSection.parse({ section: "Pricing", content: "One plan: €49 a month (Estimate).", source_refs: [] });
    expect(section.content).toEqual({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "One plan: €49 a month (Estimate)." }] }] });
    expect(FoundationsSection.safeParse({ section: "Pricing", content: "   ", source_refs: [] }).success).toBe(false);
  });
});
