"use client";
/**
 * The launch monitor (/operator/monitor; api `operator.monitor`, Launch S31). What the operator must see before users
 * feel it: the platform key refused for billing, sign-ups and the waitlist, active projects and the north star (real
 * outcomes only), sessions that failed or were blocked in the last 24 hours by reason, and platform model spend from our
 * own metering (an Estimate). Refreshes every minute. The same problems are emailed (api services/operator-alerts.ts).
 */
import { useQuery } from "@tanstack/react-query";
import { Activity } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useMemo } from "react";
import { Chip, DataTable, MetricTile, Panel, StatusPill, useFormatters, type DataTableColumn } from "@foundmill/dugout";
import { errorMessage, trpcErrorCode, type RouterOutputs } from "@/lib/trpc";
import { useTRPC } from "@/lib/trpc-react";
import { StudioFrame } from "@/components/new/StudioFrame";

type Monitor = RouterOutputs["operator"]["monitor"];
type Problem = Monitor["sessions"]["recent"][number];
type Kind = Problem["kind"];

const KIND_LABEL: Record<Kind, string> = { billing: "Billing", not_connected: "Not connected", tool_refused: "Tool refused", timeout: "Timeout", other: "Other" };
const KINDS = Object.keys(KIND_LABEL) as Kind[];
const money = (usd: number) => ({ amountMinor: Math.round(usd * 100), currency: "USD" });
const dollars = (usd: number) => usd.toLocaleString("en-US", { style: "currency", currency: "USD" });

export function OperatorMonitor({ viewer }: { viewer: { email: string | null } }) {
  const trpc = useTRPC();
  const { formatDateTime } = useFormatters();
  const q = useQuery(trpc.operator.monitor.queryOptions(undefined, { retry: false, refetchInterval: 60_000 }));
  const m = q.data;
  const columns = useMemo<DataTableColumn<Problem>[]>(
    () => [
      { id: "at", accessorKey: "at", header: "When", size: 150, cell: ({ row }) => <span className="font-mono text-mono text-secondary">{formatDateTime(row.original.at)}</span> },
      { id: "kind", accessorFn: (r) => KIND_LABEL[r.kind], header: "Reason", size: 130, cell: ({ row }) => <Chip tone={row.original.kind === "billing" ? "bad" : "neutral"}>{KIND_LABEL[row.original.kind]}</Chip> },
      {
        id: "project",
        accessorFn: (r) => r.businessName,
        header: "Project",
        size: 200,
        cell: ({ row }) =>
          row.original.agentId ? (
            <Link href={`/b/${row.original.businessId}/agents/${row.original.agentId}/history`} className="entity-link block min-w-0 truncate" data-testid="monitor-session-link">
              {row.original.businessName}
            </Link>
          ) : (
            <span className="truncate">{row.original.businessName}</span>
          ),
      },
      { id: "detail", accessorKey: "detail", header: "What happened", size: 420, meta: { grow: 1 }, cell: ({ row }) => <span className="whitespace-pre-wrap break-words text-small">{row.original.detail}</span> },
      { id: "session", accessorFn: (r) => r.sessionId ?? "", header: "Session", size: 120, cell: ({ row }) => <span className="truncate font-mono text-mono text-secondary">{row.original.sessionId?.slice(0, 8) ?? ""}</span> },
    ],
    [formatDateTime],
  );
  if (q.error && trpcErrorCode(q.error) === "NOT_FOUND") notFound();
  const billing = m?.modelBilling ?? null;
  const billingBad = !!billing || !!m?.sessions.counts.billing;
  const problems = m ? KINDS.reduce((n, k) => n + m.sessions.counts[k], 0) : 0;
  return (
    <StudioFrame title="Monitor" lede="The platform at a glance. It refreshes every minute, and the same problems are emailed to you." viewer={viewer}>
      <div className="flex flex-col gap-gutter" data-testid="operator-monitor">
        <Panel
          title="Platform key"
          loading={q.isLoading}
          error={q.error ? errorMessage(q.error) : undefined}
          onRetry={() => void q.refetch()}
          actions={m ? <StatusPill tone={billingBad ? "bad" : "good"}>{billingBad ? "Refused for billing" : "Billing normally"}</StatusPill> : undefined}
        >
          {m ? (
            <p className="text-body" data-testid="monitor-billing">
              {billing
                ? `Anthropic refused ${billing.count} calls on the platform key since ${formatDateTime(billing.since)}. Add credit or raise the spend limit in the Anthropic Console.`
                : `No billing refusal on this server. Sessions blocked for billing in the last 24 hours: ${m.sessions.counts.billing}.`}
            </p>
          ) : null}
        </Panel>
        {m ? (
          <>
            <div className="grid grid-cols-4 gap-gutter">
              <MetricTile label="Sign-ups today" value={m.signups.today} format="integer" caption={`${m.signups.week} in the last 7 days`} />
              <MetricTile label="Waitlist" value={m.waitlist.waiting} format="integer" caption={`waiting; ${m.waitlist.admitted} admitted`} />
              <MetricTile label="Active projects" value={m.projects.active} format="integer" caption="a person or an agent worked in the last 7 days" />
              <MetricTile label="With a real outcome this week" value={m.projects.northStarThisWeek} format="integer" caption={`${m.projects.northStarLastWeek} last week; simulated results never count`} />
              <MetricTile
                label="Platform spend today"
                value={money(m.spend.todayUsd)}
                estimate="estimate"
                caption={m.spendAlertUsd !== null ? `${m.spend.todayUsd > m.spendAlertUsd ? "Above" : "Alert above"} ${dollars(m.spendAlertUsd)} (UTC day)` : "No spend alert set"}
                data-testid="monitor-spend-today"
              />
              <MetricTile label="Platform spend, 7 days" value={money(m.spend.weekUsd)} estimate="estimate" />
              <MetricTile label="Failed or blocked sessions" value={problems} format="integer" caption="last 24 hours" />
              <MetricTile label="Projects near their credits" value={m.nearCap.length} format="integer" caption="80% or more of this month's credits spent" />
            </div>
            <Panel
              title="Sessions in the last 24 hours"
              actions={
                <span className="flex gap-2">
                  {KINDS.map((k) => (
                    <Chip key={k} tone={m.sessions.counts[k] ? "bad" : "neutral"}>{`${KIND_LABEL[k]} ${m.sessions.counts[k]}`}</Chip>
                  ))}
                </span>
              }
              empty={m.sessions.recent.length === 0 ? { icon: Activity, title: "No failed or blocked sessions", children: "Problems from the last 24 hours appear here." } : undefined}
            >
              {m.sessions.recent.length ? <DataTable<Problem> aria-label="Failed or blocked sessions" data={m.sessions.recent} columns={columns} getRowId={(r) => `${r.sessionId ?? r.businessId}:${r.at}`} hideFilter className="border-0" /> : null}
            </Panel>
            <div className="grid grid-cols-2 gap-gutter">
              <Panel title="Top projects by spend, 7 days (Estimate)" empty={m.spend.top.length === 0 ? { icon: Activity, title: "No platform spend this week", children: "Projects appear here once they use platform credits." } : undefined}>
                {m.spend.top.length ? (
                  <ul className="flex flex-col gap-2" data-testid="monitor-top-spend">
                    {m.spend.top.map((t) => (
                      <li key={t.businessId} className="flex justify-between gap-4 text-body">
                        <span className="truncate">{t.name}</span>
                        <span className="font-mono text-mono">{dollars(t.weekUsd)}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Panel>
              <Panel title="Near their credits" empty={m.nearCap.length === 0 ? { icon: Activity, title: "No project near its credits", children: "A project appears here at 80% of this month's credits." } : undefined}>
                {m.nearCap.length ? (
                  <ul className="flex flex-col gap-2" data-testid="monitor-near-cap">
                    {m.nearCap.map((c) => (
                      <li key={c.businessId} className="flex justify-between gap-4 text-body">
                        <span className="truncate">{c.name}</span>
                        <span className="font-mono text-mono">{`${dollars(c.spentMinor / 100)} of ${dollars(c.grantedMinor / 100)}`}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Panel>
            </div>
          </>
        ) : null}
      </div>
    </StudioFrame>
  );
}
