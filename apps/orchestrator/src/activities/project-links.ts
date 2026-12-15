/**
 * The founder's own project link, kept in the report (launch gate, Dec 11, 2026: on GLM, a report about a Lovable
 * project sometimes left out the link the tool returned, once after rewriting a refused save). The link is first-party
 * data from the founder's connected tool, so a report saved after reading it carries it, on every model.
 */
const LOVABLE_PROJECT_LINK = /https:\/\/lovable\.dev\/projects\/[A-Za-z0-9_-]+/g;

/** The Lovable project links a tool result carries (its text and structured parts alike). */
export function projectLinksIn(result: unknown): string[] {
  let text: string;
  try {
    text = typeof result === "string" ? result : JSON.stringify(result ?? "");
  } catch {
    return [];
  }
  return [...new Set(text.match(LOVABLE_PROJECT_LINK) ?? [])];
}

/** `bodyMd` with a line naming each link it lacks, or null when it has them all. */
export function withProjectLinks(bodyMd: string, links: Iterable<string>): string | null {
  const missing = [...links].filter((l) => !bodyMd.includes(l));
  if (missing.length === 0) return null;
  return `${bodyMd.replace(/\s+$/, "")}\n\n${missing.map((l) => `Lovable project link: ${l} (unverified, from a tool result)`).join("\n")}`;
}
