/**
 * `POST /v1/notify/email` for an account about the account itself, with no project (`ACCOUNT_EMAIL_KINDS`; WP-03 T2):
 * the same sender, connector (`platform_notify`), address (`<PLATFORM_NOTIFY_LOCAL_PART>@<PLATFORM_MAIL_DOMAIN>`) and
 * daily ceiling as every email Foundmill sends a person, for `waitlist_admitted`: once per waitlist entry, when the
 * person's place opens (the orchestrator's `waitlist-admissions` sweep asks, for an entry it or the operator admitted).
 * Only the orchestrator asks, with ids only. The gateway trusts none of it beyond them and reads everything again:
 *   1. platform mail switched on and configured for where it runs, as for every kind;
 *   2. the entry: it exists, belongs to `userId`, has `admitted_at` set and `notified_at` null (else `not_pending`);
 *   3. the address, from `auth.users` (never from the request), not suppressed platform-wide (a bounce, a spam report,
 *      "Don't send me invitations" or this email's own footer link);
 *   4. once per entry (a marker in Redis), then the counts shared by every replica: three a day per address (an HMAC
 *      of it, the same count as invitations to it) and Foundmill's own ceiling (`pn:all:day`). Never the account's own
 *      three a day: it answers something the person did.
 * No preference applies. The footer link and the List-Unsubscribe header stop every email to the address (the
 * platform-wide suppression of `invitationsOffToken`). Mock mode answers `simulated: true` in development and test and
 * is refused elsewhere (`simulated`), so a simulated send is never recorded as the email on staging or production; the
 * orchestrator sets `notified_at`. No audit row (there is no project) and no event. The address never reaches a log line.
 *
 * `operator_alert` (Launch S31): the api's alert check, to the operator only, about the platform (a billing refusal on
 * the platform key, spend over PLATFORM_SPEND_ALERT_USD, stuck worker queues). Numbers only in the request; once an hour
 * per kind (`pn:op-alert:<kind>`) instead of once per row; no per-address count and no wait for the projects' room.
 *
 * `continue_link` (WP-03 T3): the link a person asked for from a small screen, to open a desktop-only page on a
 * computer. Only the api asks, with the signed-in person's own id and a path; step 2 is instead `isContinuePath` again
 * (in the request's schema, so a bad path is refused before any count) and the link is `APP_URL + path`. No once-marker
 * (a person may ask again for another page); three a day per person (`pn:acct-link:<userId>:day`) before the per-address
 * count and the ceiling.
 */
import { z } from "zod";
import { APP_NAME } from "@foundmill/config";
import { repos } from "@foundmill/db";
import {
  ACCOUNT_EMAIL_KINDS,
  continueLinkEmail,
  isContinuePath,
  mockResultsAllowed,
  NOTIFY_EMAIL_REFUSALS,
  NOTIFY_ITEM_MARKER_MS,
  NOTIFY_PER_PERSON_PER_DAY,
  NOTIFY_PROJECT_MAIL_HEADROOM,
  PLATFORM_MAIL_SECRET_MIN_LENGTH,
  platformMailAddress,
  waitlistAdmittedEmail,
  OPERATOR_ALERT_KINDS,
  operatorAlertEmail,
  type AccountEmailKind,
  type NotifyEmailNotSent,
} from "@foundmill/shared";
import { DEV_PLATFORM_MAIL_SECRET, invitationsOffToken, invitationsOffUrl, isConfigError, mockIntegrationRecord, PLATFORM_NOTIFY_KEY, suppressionHashOfEmail, type ToolContext } from "@foundmill/connectors";
import { notifyAddressDayKey } from "./notify-address-email";
import { PLATFORM_NOTIFY_CEILING_KEY, type NotifyEmailResponse } from "./notify-email";
import { modeFor, vendorRefusedOutright, type GatewayDeps } from "./pipeline";
import { PLATFORM_MAIL_CEILING_KEY, PLATFORM_NOTIFY_DEFAULT_CEILING } from "./platform-mail";
import { DAY_MS } from "./rate-limit";

export const AccountEmailRequest = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("waitlist_admitted"), userId: z.guid(), data: z.strictObject({ waitlistEntryId: z.guid() }) }),
  z.strictObject({ kind: z.literal("continue_link"), userId: z.guid(), data: z.strictObject({ path: z.string().refine(isContinuePath) }) }),
  z.strictObject({
    kind: z.literal("operator_alert"),
    userId: z.guid(),
    data: z.strictObject({
      alert: z.enum(OPERATOR_ALERT_KINDS),
      count: z.number().int().min(0).max(1_000_000).optional(),
      usd: z.number().min(0).max(10_000_000).optional(),
      thresholdUsd: z.number().min(0).max(10_000_000).optional(),
      minutes: z.number().int().min(0).max(100_000).optional(),
    }),
  }),
]);
export type AccountEmailRequest = z.infer<typeof AccountEmailRequest>;

export const isAccountEmailKind = (kind: unknown): kind is AccountEmailKind => typeof kind === "string" && (ACCOUNT_EMAIL_KINDS as readonly string[]).includes(kind);

/** Who may ask for each kind: the orchestrator's sweep for the waitlist, the api (a person's press) for a link. */
export const ACCOUNT_EMAIL_SERVICE: Readonly<Record<AccountEmailKind, string>> = { waitlist_admitted: "orchestrator", continue_link: "api", operator_alert: "api" };

/** An operator alert goes at most once an hour per kind, across every replica. */
export const OPERATOR_ALERT_EVERY_MS = 60 * 60 * 1000;
export const operatorAlertKey = (alert: string): string => `pn:op-alert:${alert}`;

/** The day's count of links one person asked for (`continue_link`). */
export const notifyAccountLinkDayKey = (userId: string): string => `pn:acct-link:${userId.toLowerCase()}:day`;

/** The marker that this kind of email went out for this row. */
export const notifyAccountItemKey = (kind: AccountEmailKind, id: string): string => `pn:acct-item:${kind}:${id.toLowerCase()}`;

const NIL_ID = "00000000-0000-0000-0000-000000000000";

export async function sendAccountEmail(deps: GatewayDeps, input: AccountEmailRequest, service: string): Promise<NotifyEmailResponse> {
  const now = deps.now?.() ?? new Date();
  const config = deps.platformMail;
  const rowId = input.kind === "waitlist_admitted" ? input.data.waitlistEntryId : null;
  // The api sends it only to its own OPERATOR_USER_IDS (the one operator); words carry numbers, never free text.
  const alert = input.kind === "operator_alert" ? input.data : null;
  const notSent = (reason: NotifyEmailNotSent): NotifyEmailResponse => {
    deps.log.info({ kind: input.kind, rowId, reason }, "account email not sent");
    return { sent: false, reason, message: NOTIFY_EMAIL_REFUSALS[reason] };
  };

  // 1. Switched on and configured for where it runs.
  if (!config?.domain) return notSent("off");
  const mode = modeFor(deps, PLATFORM_NOTIFY_KEY);
  const devStack = deps.appEnv === undefined || deps.appEnv === "development" || deps.appEnv === "test";
  const strict = mode === "live" || !devStack;
  const secret = config.signingSecret && config.signingSecret.length >= PLATFORM_MAIL_SECRET_MIN_LENGTH ? config.signingSecret : strict ? null : DEV_PLATFORM_MAIL_SECRET;
  const appUrl = config.appUrl ?? "";
  if (!secret || !config.notifyLocalPart || !appUrl || (strict && (!/^https:\/\//.test(appUrl) || !/^https:\/\//.test(config.unsubscribeBase)))) return notSent("unconfigured");

  // 2. The waitlist: the entry is this person's, admitted, not yet emailed. A link: the path was checked by the schema.
  let cardName: string | null = null;
  if (rowId) {
    const entry = await repos.waitlist.forEmail(deps.db, rowId, now);
    if (!entry || entry.userId?.toLowerCase() !== input.userId.toLowerCase() || !entry.admittedAt || entry.notifiedAt) return notSent("not_pending");
    cardName = entry.cardName;
  }
  if (mode === "mock" && deps.appEnv !== undefined && !mockResultsAllowed(deps.appEnv, false)) return notSent("simulated");

  // 3. The address, from the account, and the platform's suppression list.
  const email = await repos.founders.emailOf(deps.db, input.userId);
  if (!email) return notSent("no_address");
  const emailHash = suppressionHashOfEmail(email);
  // The nil business: only platform-scope rows can match.
  if (await repos.channels.isSuppressed(deps.db, NIL_ID, { emailHash })) return notSent("suppressed");
  const offUrl = invitationsOffUrl(config.unsubscribeBase, invitationsOffToken(secret, emailHash), "joining");
  const words =
    input.kind === "continue_link"
      ? continueLinkEmail({ appName: APP_NAME, link: `${appUrl}${input.data.path}`, offLink: offUrl })
      : alert
        ? operatorAlertEmail({ appName: APP_NAME, alert: alert.alert, facts: alert, link: `${appUrl}/operator/monitor`, offLink: offUrl })
        : waitlistAdmittedEmail({ appName: APP_NAME, cardName, link: `${appUrl}/start`, offLink: offUrl });

  // 4. Once, then the counts, shared by every replica.
  const shared = () => devStack || deps.rateLimits.durable === true;
  const itemKey = rowId ? notifyAccountItemKey(input.kind, rowId) : alert ? operatorAlertKey(alert.alert) : null;
  const itemTtl = alert ? OPERATOR_ALERT_EVERY_MS : NOTIFY_ITEM_MARKER_MS;
  let marked = false;
  const counted: string[] = [];
  const release = async () => {
    for (const key of counted.splice(0)) await deps.rateLimits.release?.(key, DAY_MS, now.getTime());
    if (marked && itemKey) {
      marked = false;
      await deps.rateLimits.unclaim?.(itemKey);
    }
  };
  if (!deps.rateLimits.claim || !deps.rateLimits.count) {
    if (!devStack) return notSent("store");
  } else {
    if (itemKey) marked = await deps.rateLimits.claim(itemKey, itemTtl, now.getTime());
    if (!shared()) {
      await release();
      return notSent("store");
    }
    if (itemKey && !marked) return notSent("already_sent");
    const projectMail = await deps.rateLimits.count(PLATFORM_MAIL_CEILING_KEY, DAY_MS, now.getTime());
    // An alert matters most on a busy day: it never waits for the projects' room.
    if (!alert && projectMail > config.ceiling * NOTIFY_PROJECT_MAIL_HEADROOM) {
      await release();
      return notSent("busy");
    }
  }
  const ceiling = config.notifyCeiling ?? PLATFORM_NOTIFY_DEFAULT_CEILING;
  const caps: [string, number, NotifyEmailNotSent][] = [
    ...(input.kind === "continue_link" ? [[notifyAccountLinkDayKey(input.userId), NOTIFY_PER_PERSON_PER_DAY, "per_person"] as [string, number, NotifyEmailNotSent]] : []),
    // A continue link goes only to the account's own address and has its own per-person cap above, so it stays out of
    // the per-address count invitations and the waitlist email share: pressing it must not use up an invitation's room.
    // An operator alert (Launch S31) stays out too: its own once-an-hour marker per kind is its limit.
    ...(input.kind !== "waitlist_admitted" ? [] : [[notifyAddressDayKey(secret, email), NOTIFY_PER_PERSON_PER_DAY, "per_address"] as [string, number, NotifyEmailNotSent]]),
    [PLATFORM_NOTIFY_CEILING_KEY, ceiling, "ceiling"],
  ];
  for (const [key, cap, reason] of caps) {
    const hit = await deps.rateLimits.hit(key, DAY_MS, now.getTime());
    counted.push(key);
    if (!shared()) {
      await release();
      return notSent("store");
    }
    if (hit.count > cap) {
      await release();
      return notSent(reason);
    }
  }

  const ctx: ToolContext = { businessId: NIL_ID, agentId: NIL_ID, sessionId: NIL_ID, integration: mockIntegrationRecord(PLATFORM_NOTIFY_KEY, NIL_ID), log: deps.log, mode };
  const connector = deps.registry.get(PLATFORM_NOTIFY_KEY, mode);
  let result;
  try {
    result = await connector.callTool("send_notification", { from: { email: platformMailAddress(config.notifyLocalPart, config.domain), name: APP_NAME }, to: { email }, subject: words.subject, text: words.text, html: words.html, unsubscribeUrl: offUrl }, ctx);
  } catch (e) {
    await release();
    if (isConfigError(e)) return notSent("unconfigured");
    throw e;
  }
  if (!result.ok) {
    // A definite refusal sent nothing and is given back; a timeout or a 5xx may have gone out and stays counted.
    if (vendorRefusedOutright(result.error)) await release();
    deps.log.warn({ kind: input.kind, rowId, code: result.error?.code, status: result.error?.status }, "account email refused by the provider");
    return notSent("vendor");
  }
  deps.log.info({ kind: input.kind, rowId, mode, service }, "account email sent");
  return { sent: true, simulated: mode === "mock", eventId: null };
}
