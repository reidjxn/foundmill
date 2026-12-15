/**
 * Plain markdown to the fixed-depth Tiptap document the schemas hold (`TiptapDoc` in ./schemas.ts). A model without
 * structured outputs (GLM) writes a section's text as markdown instead of the nested document JSON it kept getting
 * wrong (the WP-13 T10 gate runs, Dec 8-10, 2026); this builds the document in code. Headings (#, ##, ### → level 2-4),
 * paragraphs, "-"/"*" bullet lists and "1." ordered lists, with **bold** and *italic*. Anything else is paragraph text.
 */
type Mark = { type: "bold" | "italic" };
type Text = { type: "text"; text: string; marks?: Mark[] };
type Para = { type: "paragraph"; content: Text[] };
type Block = Para | { type: "heading"; attrs: { level: number }; content: Text[] } | { type: "bulletList" | "orderedList"; content: { type: "listItem"; content: Para[] }[] };

/** "**a** b *c*" → text nodes with marks; empty runs are dropped. */
export function inlineMarkdown(line: string): Text[] {
  const out: Text[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|_([^_\s][^_]*)_/g;
  let last = 0;
  const push = (text: string, marks?: Mark[]) => {
    if (text.length) out.push(marks ? { type: "text", text, marks } : { type: "text", text });
  };
  for (const m of line.matchAll(re)) {
    push(line.slice(last, m.index));
    if (m[1] !== undefined) push(m[1], [{ type: "bold" }]);
    else push((m[2] ?? m[3])!, [{ type: "italic" }]);
    last = m.index! + m[0].length;
  }
  push(line.slice(last));
  return out;
}

export function markdownToDoc(md: string): { type: "doc"; content: Block[] } {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { kind: "bulletList" | "orderedList"; items: string[] } | null = null;
  const flushPara = () => {
    const content = inlineMarkdown(para.join(" ").replace(/\s+/g, " ").trim());
    if (content.length) blocks.push({ type: "paragraph", content });
    para = [];
  };
  const flushList = () => {
    if (list) {
      const items = list.items.map((t) => inlineMarkdown(t.trim())).filter((c) => c.length).map((content) => ({ type: "listItem" as const, content: [{ type: "paragraph" as const, content }] }));
      if (items.length) blocks.push({ type: list.kind, content: items });
    }
    list = null;
  };
  for (const raw of md.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    const bullet = /^[-*•]\s+(.+)$/.exec(line);
    const ordered = /^\d+[.)]\s+(.+)$/.exec(line);
    if (!line) {
      flushPara();
      flushList();
    } else if (heading) {
      flushPara();
      flushList();
      const content = inlineMarkdown(heading[2]!.replace(/\s*#+\s*$/, ""));
      if (content.length) blocks.push({ type: "heading", attrs: { level: Math.min(4, Math.max(2, heading[1]!.length)) }, content });
    } else if (bullet || ordered) {
      flushPara();
      const kind = bullet ? "bulletList" : "orderedList";
      if (list && list.kind !== kind) flushList();
      list ??= { kind, items: [] };
      list.items.push((bullet ?? ordered)![1]!);
    } else if (list && /^\s{2,}\S/.test(raw)) {
      list.items[list.items.length - 1] += ` ${line}`;
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return { type: "doc", content: blocks };
}
