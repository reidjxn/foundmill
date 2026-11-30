/**
 * The operator's launch monitor (Launch S31): sign-ups, projects, the north star, failed or blocked agent sessions and
 * the platform's model spend, read on demand for `/operator/monitor` and by the api's alert check. Read-only SQL with the
 * service role, across every project; only the operator (`OPERATOR_USER_IDS`) reaches it.
 *
 * Every project read is a real one (`real_businesses`, 0155); active projects also leave out Foundmill's own.
 *
 * Spend is the platform key's (`billed_to = 'credits'`): the ledger, plus what people drafted before a project
 * (`account_usage`) and the signed-out idea box (`idea_drafts`, live only). It comes from our own metering, not from
 * Anthropic's bill, so the screen labels it Estimate. Dollars: millionths of a cent / 1e8.
 *
 * The north star reuses the nightly query (`metrics.ts` `north_star`) with the window ending tomorrow, so its newest row
 * is this week so far. Session problems come from `task.blocked` events (the orchestrator writes one for every blocked
 * or failed session, with the reason and the session id); a founder's stop and a turn-limit checkpoint are not problems.
 */
import { sql } from "drizzle-orm";
import { rowsOf, type Executor } from "./_shared";
import { boundMetricSql, METRIC_QUERIES, metricWindowEnd } from "./metrics";
import { periodOf } from "./usage";

const DAY_MS = 86_400_000;
const LEDGER_USD = "coalesce(u.cost_micro_minor, u.cost_minor * 1000000)";
/** The orchestrator's words when the platform key's Anthropic account refuses a session's call for billing. */
export const PLATFORM_BILLING_DETAIL = "the platform's Anthropic account refused the call for billing";
/** Projects shown as near their credits once this share of what they were granted this month is spent. */
export const NEAR_CAP_SHARE = 0.8;

export const SESSION_PROBLEM_KINDS = ["billing", "not_connected", "tool_refused", "timeout", "other"] as const;
export type SessionProblemKind = (typeof SESSION_PROBLEM_KINDS)[number];

/** A `task.blocked` reason (packages/events TASK_BLOCKED_REASONS) and its detail, as the monitor groups it; null: not a problem. */
export function sessionProblemKind(reason: string, detail: string): SessionProblemKind | null {
  if (reason === "stopped" || reason === "turn_limit") return null;
  if (reason === "budget") return "billing";
  if (reason === "not_connected" || reason === "credential") return "not_connected";
  if (reason === "approval_rejected") return "tool_refused";
  if (reason === "awaiting_approval" || /timed? ?out/i.test(detail)) return "timeout";
  return "other";
}

export interface SessionProblem {
  kind: SessionProblemKind;
  reason: string;
  detail: string;
  at: string;
  businessId: string;
  businessName: string;
  agentId: string | null;
  sessionId: string | null;
}

export interface OperatorMonitor {
  at: string;
  signups: { today: number; week: number };
  waitlist: { admitted: number; waiting: number };
  projects: { active: number; northStarThisWeek: number; northStarLastWeek: number };
  sessions: { counts: Record<SessionProblemKind, number>; recent: SessionProblem[] };
  /** US dollars, from our own metering (Estimate). */
  spend: { todayUsd: number; weekUsd: number; top: { businessId: string; name: string; weekUsd: number }[] };
  nearCap: { businessId: string; name: string; spentMinor: number; grantedMinor: number }[];
}

const num = (v: unknown): number => Number(v ?? 0);
const rows = async (db: Executor, text: string) => rowsOf(await db.execute(sql.raw(text)));
const iso = (d: Date) => `'${d.toISOString()}'::timestamptz`;

/** Platform-key spend since `from`, in US dollars. */
function spendSql(from: Date): string {
  return `select round((
    coalesce((select sum(${LEDGER_USD}) from usage_ledger u join real_businesses r on r.id = u.business_id where u.billed_to = 'credits' and u.currency = 'USD' and u.occurred_at >= ${iso(from)}), 0)
  + coalesce((select sum(a.cost_micro_minor) from account_usage a where a.occurred_at >= ${iso(from)}), 0)
  + coalesce((select sum(d.cost_micro) from idea_drafts d where d.model_mode = 'live' and d.created_at >= ${iso(from)}), 0)
  ) / 1e8, 4) as usd`;
}

export const operatorMonitorRepo = {
  /** Platform-key spend since the start of today (UTC), in US dollars (Estimate); the alert check reads it every minute. */
  async spendTodayUsd(db: Executor, now: Date = new Date()): Promise<number> {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    return num((await rows(db, spendSql(start)))[0]?.usd);
  },

  /** Sessions the platform key's Anthropic account refused for billing since `since`. */
  async platformBillingRefusals(db: Executor, since: Date): Promise<number> {
    const [r] = await rows(db, `select count(*)::int as n from events e where e.type = 'task.blocked' and e.payload->>'reason' = 'budget'
      and position('${PLATFORM_BILLING_DETAIL.replace(/'/g, "''")}' in coalesce(e.payload->>'detail', '')) > 0 and e.occurred_at >= ${iso(since)}
      and e.business_id in (select id from real_businesses)`);
    return num(r?.n);
  },

  async snapshot(db: Executor, now: Date = new Date()): Promise<OperatorMonitor> {
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
    const dayAgo = new Date(now.getTime() - DAY_MS);

    const [people] = await rows(db, `select
      (select count(*) from auth.users where created_at >= ${iso(today)})::int as today,
      (select count(*) from auth.users where created_at >= ${iso(weekAgo)})::int as week,
      (select count(*) from waitlist_entries where admitted_at is not null)::int as admitted,
      (select count(*) from waitlist_entries where admitted_at is null)::int as waiting`);

    // Active: a real project (not a sample, not Foundmill's own) where a person or an agent did something this week.
    const [active] = await rows(db, `select count(distinct b.id)::int as n from businesses b
      join real_businesses r on r.id = b.id and not r.is_house
      where b.archived_at is null
        and (exists (select 1 from agent_sessions s where s.business_id = b.id and s.started_at >= ${iso(weekAgo)})
          or exists (select 1 from events e where e.business_id = b.id and e.actor->>'kind' = 'user' and e.occurred_at >= ${iso(weekAgo)}))`);

    const northStar = METRIC_QUERIES.find((q) => q.name === "north_star")!;
    const weeks = (await rows(db, boundMetricSql(northStar.text, metricWindowEnd(now)))).map((w) => ({ week: String(w.week), n: num(w.projects_with_real_outcome) })).sort((a, b) => b.week.localeCompare(a.week));
    const monday = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY_MS).toISOString().slice(0, 10);
    const lastMonday = new Date(Date.parse(monday) - 7 * DAY_MS).toISOString().slice(0, 10);

    const problems: SessionProblem[] = [];
    const counts = Object.fromEntries(SESSION_PROBLEM_KINDS.map((k) => [k, 0])) as Record<SessionProblemKind, number>;
    for (const r of await rows(db, `select e.payload->>'reason' as reason, coalesce(e.payload->>'detail', '') as detail, e.occurred_at, e.business_id, b.name,
        e.payload->>'assigneeAgentId' as agent_id, e.payload->>'sessionId' as session_id
      from events e join real_businesses r on r.id = e.business_id join businesses b on b.id = r.id
      where e.type = 'task.blocked' and e.occurred_at >= ${iso(dayAgo)} order by e.occurred_at desc limit 500`)) {
      const kind = sessionProblemKind(String(r.reason ?? ""), String(r.detail));
      if (!kind) continue;
      counts[kind] += 1;
      if (problems.length < 50) problems.push({ kind, reason: String(r.reason), detail: String(r.detail).slice(0, 300), at: new Date(String(r.occurred_at)).toISOString(), businessId: String(r.business_id), businessName: String(r.name), agentId: r.agent_id ? String(r.agent_id) : null, sessionId: r.session_id ? String(r.session_id) : null });
    }

    const [todaySpend] = await rows(db, spendSql(today));
    const [weekSpend] = await rows(db, spendSql(weekAgo));
    const top = await rows(db, `select b.id, b.name, round(sum(${LEDGER_USD}) / 1e8, 4) as usd from usage_ledger u join real_businesses r on r.id = u.business_id join businesses b on b.id = r.id
      where u.billed_to = 'credits' and u.currency = 'USD' and u.occurred_at >= ${iso(weekAgo)} group by 1, 2 order by 3 desc limit 10`);
    // This month's credits: the project's own row, or its owner's included credits (0164), whichever is nearer its end.
    const nearCap = await rows(db, `select b.id, b.name, c.spent, c.granted from real_businesses r join businesses b on b.id = r.id
      cross join lateral (
        select cb.spent_minor as spent, cb.granted_minor as granted from credit_balances cb where cb.business_id = b.id and cb.period = '${periodOf(now)}' and cb.granted_minor > 0
        union all
        select oc.spent_minor, oc.granted_minor from owner_credits oc where oc.user_id = b.created_by and oc.period = '${periodOf(now)}' and oc.granted_minor > 0
      ) c
      where b.archived_at is null and c.spent >= c.granted * ${NEAR_CAP_SHARE}
      order by c.spent::float / c.granted desc limit 25`);

    return {
      at: now.toISOString(),
      signups: { today: num(people?.today), week: num(people?.week) },
      waitlist: { admitted: num(people?.admitted), waiting: num(people?.waiting) },
      projects: { active: num(active?.n), northStarThisWeek: weeks.find((w) => w.week === monday)?.n ?? 0, northStarLastWeek: weeks.find((w) => w.week === lastMonday)?.n ?? 0 },
      sessions: { counts, recent: problems },
      spend: { todayUsd: num(todaySpend?.usd), weekUsd: num(weekSpend?.usd), top: top.map((t) => ({ businessId: String(t.id), name: String(t.name), weekUsd: num(t.usd) })) },
      nearCap: [...new Map(nearCap.map((c) => [String(c.id), { businessId: String(c.id), name: String(c.name), spentMinor: num(c.spent), grantedMinor: num(c.granted) }])).values()],
    };
  },
};
