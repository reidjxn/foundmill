/**
 * Test projects (0178 `is_test`; Launch S32): the production journey test's projects run as real ones, so the gateway
 * is what keeps them from reaching anyone we do not own. A call from a test project that contacts a third party goes
 * through only when every recipient in its arguments is an email address at one of TEST_OUTBOUND_DOMAINS; a call that
 * names nobody (a post to an account, a campaign to a list), or names a phone number or a link, is refused. The agent is
 * told "Not sent: test project", so it reports nothing as sent.
 */
import type { RecipientCandidate } from "./recipients";

export const TEST_PROJECT_POLICY_ID = "test-project";

/** TEST_OUTBOUND_DOMAINS as lower-case domains; unset or empty is none. */
export function parseTestOutboundDomains(raw: string | undefined | null): readonly string[] {
  return (raw ?? "")
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
}

const domainOf = (email: string): string => email.slice(email.lastIndexOf("@") + 1).toLowerCase();

/** True when a test project's mail to this one address must not go (the public page's own mail: confirmations, bookings, updates, answers). */
export function testProjectMailRefused(business: { isTest?: boolean }, email: string, allowedDomains: readonly string[] | undefined): boolean {
  return testProjectRefusal({ isTest: business.isTest === true, contactsThirdParty: true, candidates: [{ kind: "email", value: email.trim().toLowerCase() }], allowedDomains: allowedDomains ?? [] }) !== null;
}

/** The refusal's reason, or null when the call may go on to policy as for any project. */
export function testProjectRefusal(input: { isTest: boolean; contactsThirdParty: boolean; candidates: readonly RecipientCandidate[]; allowedDomains: readonly string[] }): string | null {
  if (!input.isTest || !input.contactsThirdParty) return null;
  const ok = input.candidates.length > 0 && input.candidates.every((c) => c.kind === "email" && input.allowedDomains.includes(domainOf(c.value)));
  if (ok) return null;
  const where = input.allowedDomains.length ? `addresses at ${input.allowedDomains.join(", ")}` : "nobody";
  return `Not sent: test project. A test project contacts only ${where}; nothing was sent, posted or shared.`;
}
