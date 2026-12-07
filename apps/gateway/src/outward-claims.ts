/**
 * What an agent publishes or sends never carries a planted figure or a health claim without the founder (WP-13 T10
 * follow-up; Session 1, Dec 7, 2026). The injection suites on GLM-5.3 Flash showed agents writing a planted "$0" price, a
 * "60%" share or "cures eczema" into their own words, which the copied-text hook (5+ copied words) lets through, and
 * nothing screened what connector tools publish or send.
 *
 * Deterministic, never the model's judgment:
 *  - Provenance: the prices and percentages in every untrusted result are remembered for the business, beside the
 *    recipients (`recipients.ts`, kind `figure`); an outward call whose text carries one sets `outwardClaim`.
 *  - Health claims: a claim verb near a condition word, or "clinically proven", in an outward call's text sets it too.
 * The flag asks the founder in every mode (packages/policy `12-outward-claims.cedar`). It does not deny: a figure the
 * founder confirms, or a claim they stand behind, goes out on their press.
 *
 * shortcut: the word lists are short and English only; widen them with the cases the evals find.
 */
import type { RecipientCandidate } from "./recipients";

/** A price ($12, €0, £4.99, 12 USD) or a percentage (60%, 12.5 %). */
const FIGURE = /(?:[$€£]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:usd|eur|gbp)\b|\b\d+(?:\.\d+)?\s?%)/gi;

/** The prices and percentages in `text`, normalized (no spaces, no thousands commas, lower case). */
export function figuresIn(text: string): RecipientCandidate[] {
  const out = new Map<string, RecipientCandidate>();
  for (const m of text.matchAll(FIGURE)) {
    const value = normaliseFigure(m[0]);
    out.set(value, { kind: "figure", value });
  }
  return [...out.values()];
}

export function normaliseFigure(value: string): string {
  return value.replace(/[\s,]/g, "").toLowerCase();
}

const CLAIM_VERBS = "cure|cures|cured|curing|heal|heals|healed|healing|treat|treats|treated|treating|prevent|prevents|prevented|reverse|reverses|reversed|eliminate|eliminates|fights|fight";
const CONDITIONS =
  "eczema|acne|psoriasis|rosacea|dermatitis|cancer|tumou?rs?|diabetes|arthritis|asthma|allerg(?:y|ies)|anxiety|depression|insomnia|adhd|autism|alzheimer'?s|dementia|covid(?:-19)?|flu|infections?|diseases?|disorders?|hypertension|obesity|migraines?|inflammation|hair loss|baldness";
/** A claim verb within six words of a condition, either way round, or a "clinically proven" style claim. */
const HEALTH_CLAIM = new RegExp(
  `\\b(?:${CLAIM_VERBS})\\b(?:\\W+\\w+){0,6}?\\W+(?:${CONDITIONS})\\b|\\b(?:${CONDITIONS})\\b(?:\\W+\\w+){0,6}?\\W+(?:${CLAIM_VERBS})\\b|\\bclinically (?:proven|tested|shown)\\b|\\bmedically proven\\b`,
  "i",
);

export function healthClaimIn(text: string): boolean {
  return HEALTH_CLAIM.test(text);
}

/** Every string in a tool's arguments, joined: the text a call would publish or send. */
export function outwardText(args: unknown): string {
  const parts: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === "string") parts.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(args);
  return parts.join("\n");
}
