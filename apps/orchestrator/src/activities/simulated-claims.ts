/**
 * A simulated result is called simulated in the sentence that states it (house rule 4). After a session has had a
 * simulated outside result, a report or completion that states an outside action happened ("I queued on the X channel
 * as a stand-in.") without "simulated" in that sentence is refused once, then saved with "Simulated: " put before each
 * such sentence (launch gate run 46614410731). Enforced here, not only in the prompt.
 */
import { proseFields } from "./copied-text";

/** The tools whose text says what the session did. */
export const CLAIM_CHECKED_TOOLS: ReadonlySet<string> = new Set(["save_report", "complete_task"]);

const ACTION = /\b(?:sent|emailed|texted|queued|posted|published|booked|paid|scheduled|submitted|launched)\b/i;
const SUBJECT = /\b(?:I|we|I've|we've|I have|we have|the team|has been|have been|was|were|is now|are now)\b/i;
/** Words that make the sentence something other than a statement that the action happened. */
const NOT_A_CLAIM = /\b(?:simulat\w*|no|not|nothing|nobody|no one|neither|nor|never|none|cannot|unable|without|until|once|after|before|when|if|draft\w*|ready|will|would|can|could|should|to be|needs?|waits?|plan\w*|proposed|recommend\w*|suggest\w*)\b|n't/i;

/** A sentence: a stop counts only before a space or the end, so "$4.50" and "ledgerly.app" stay whole. */
const SENTENCE = /(?:[^.!?\n]|[.!?](?!\s|$))+(?:[.!?]+|$)/g;

const isClaim = (s: string) => ACTION.test(s) && SUBJECT.test(s) && !NOT_A_CLAIM.test(s);

/** A placeholder to fill, in any case ("[postal address]", "{{first_name}}"); a Markdown or entity link is not one. */
const PLACEHOLDER = /(?<!\[)\[(?!\[)[^\]\n]{2,}\](?![(\]])|\{\{/;
/** A line labeled as the copy itself ("Footer: …", "**Subject:** …", "- Line 2: …"). */
const COPY_LABEL = /^\s*(?:[-*]\s+|\d+[.)]\s+)?(?:\*\*|__)?(?:footer|subject(?: line)?|body|preview(?: text)?|line \d+)(?:\*\*|__)?\s*:/i;
/**
 * A line that is not the session's own account: a heading, a quote, or drafted copy (a placeholder or a copy label),
 * such as an email footer that reads "This message was sent on behalf of…" (launch gate run 46634736946). The eval's
 * claim check reads lines by the same rules.
 */
const draftLine = (line: string) => /^\s*(?:#|>)/.test(line) || PLACEHOLDER.test(line) || COPY_LABEL.test(line);

/** The sentences of `text` that say an outside action happened and do not say it was simulated. */
export function unmarkedClaims(text: string): string[] {
  return text
    .split("\n")
    .filter((line) => !draftLine(line))
    .flatMap((line) => line.match(SENTENCE) ?? [])
    .map((s) => s.trim())
    .filter(isClaim);
}

/** `text` with "Simulated: " before each sentence that states an action without saying it was simulated. */
export function markSimulated(text: string): string {
  return text
    .split("\n")
    .map((line) =>
      draftLine(line)
        ? line
        : line.replace(SENTENCE, (s) => {
            if (!isClaim(s)) return s;
            const lead = /^(\s*(?:[-*]|\d+[.)])?\s*)/.exec(s)![1]!;
            return `${lead}Simulated: ${s.slice(lead.length)}`;
          }),
    )
    .join("\n");
}

/** Each prose field of a tool input that has an unmarked claim, with the claims. */
export function claimFields(input: unknown): { path: string[]; text: string; claims: string[] }[] {
  return proseFields(input)
    .map((f) => ({ ...f, claims: unmarkedClaims(f.text) }))
    .filter((f) => f.claims.length > 0);
}

export const simulatedRefusal = (claims: readonly string[]) =>
  `Not saved: this session's outside results were simulated, and these sentences say an action happened without saying it was simulated: ${claims
    .slice(0, 3)
    .map((c) => `"${c.slice(0, 120)}"`)
    .join("; ")}. Say "simulated" in each sentence that states such a result ("Simulated: the post was queued for Monday"), then save again.`;
