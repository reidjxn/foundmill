/**
 * One name everywhere (Nov 8, 2026): a note names an agent only by its exact manifest name, as
 * `[[ent:<id>|<name>]]` markup in the body and option lines and as plain text in the subject. A model sometimes writes
 * the full name without markup, a first name alone ("Priya" for "Priya Natarajan") or markup carrying a shortened name.
 * This pass mends those three cases from the manifest, so the rule holds whatever the model wrote. It touches agents
 * only, and leaves alone a name part that another entity is also called by or that two agents share.
 */
import { normalizeName } from "./manifest";
import { DEFAULT_STOPLIST } from "./stoplist";

export interface AgentNameEntry {
  readonly id: string;
  readonly kind: string;
  readonly name: string;
  readonly aliases?: readonly string[];
}

const MARKUP = /\[\[ent:([^|\]]+)\|([^\]]*)\]\]/g;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Mends agent names in one text. `plain` is for the subject: names stay plain text there, at their full manifest name. */
export function linkAgentNames(text: string, entries: readonly AgentNameEntry[], options: { plain?: boolean } = {}): string {
  const agents = entries.filter((e) => e.kind === "agent" && e.name.trim().length > 0);
  if (agents.length === 0 || text.length === 0) return text;
  const byId = new Map(agents.map((a) => [a.id, a] as const));
  const otherWords = new Set(entries.filter((e) => e.kind !== "agent").flatMap((e) => [e.name, ...(e.aliases ?? [])].flatMap((n) => n.split(/\s+/))));
  const partCount = new Map<string, number>();
  for (const a of agents) for (const p of new Set(a.name.split(/\s+/))) partCount.set(p, (partCount.get(p) ?? 0) + 1);

  // What a match stands for: the full name, or a part that can only mean one agent.
  const targets = new Map<string, AgentNameEntry>();
  for (const a of agents) targets.set(a.name, a);
  for (const a of agents) {
    const parts = a.name.split(/\s+/);
    if (parts.length < 2) continue;
    for (const p of parts) {
      if (p.length < 3 || otherWords.has(p) || partCount.get(p) !== 1 || targets.has(p) || DEFAULT_STOPLIST.has(normalizeName(p))) continue;
      targets.set(p, a);
    }
  }
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])(${[...targets.keys()].sort((x, y) => y.length - x.length).map(escape).join("|")})(?![\\p{L}\\p{N}_])`, "gu");
  const write = (a: AgentNameEntry) => (options.plain ? a.name : `[[ent:${a.id}|${a.name}]]`);

  let out = "";
  let last = 0;
  for (const m of text.matchAll(MARKUP)) {
    out += text.slice(last, m.index).replace(pattern, (w) => write(targets.get(w)!));
    const agent = byId.get(m[1]!);
    out += agent && m[2]!.trim() !== agent.name ? write(agent) : m[0];
    last = m.index! + m[0].length;
  }
  return out + text.slice(last).replace(pattern, (w) => write(targets.get(w)!));
}

interface NoteShape {
  subject: string;
  body_md: string;
  decision?: { options: Array<{ label: string; consequence: string; because?: string | null }> } | null;
}

/** The same pass over every field of a note a founder reads: the subject (plain), the body and each option line. */
export function mendAgentNames<T extends NoteShape>(note: T, entries: readonly AgentNameEntry[]): T {
  const link = (s: string) => linkAgentNames(s, entries);
  return {
    ...note,
    subject: linkAgentNames(note.subject, entries, { plain: true }),
    body_md: link(note.body_md),
    decision: note.decision
      ? { ...note.decision, options: note.decision.options.map((o) => ({ ...o, label: link(o.label), consequence: link(o.consequence), ...(o.because ? { because: link(o.because) } : {}) })) }
      : note.decision,
  };
}
