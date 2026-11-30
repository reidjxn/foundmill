/**
 * /operator/monitor — the launch monitor (Launch S31): sign-ups, projects, the north star, failed or blocked agent
 * sessions, platform model spend and the platform key's health. Desktop only. Read on the server first: anyone outside
 * `OPERATOR_USER_IDS` gets the plain not-found page, never the monitor.
 */
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { OperatorMonitor } from "@/components/operator/OperatorMonitor";
import { ApiErrorPage } from "@/components/shell/ApiErrorPage";
import { trpcErrorCode } from "@/lib/trpc";
import { serverApi } from "@/lib/trpc-server";

export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function OperatorMonitorPage() {
  const server = await serverApi();
  if (!server) redirect("/login?next=%2Foperator%2Fmonitor");
  try {
    await server.api.operator.monitor.query();
  } catch (err) {
    if (trpcErrorCode(err) === "NOT_FOUND") notFound();
    return <ApiErrorPage error={err} email={server.auth.email} />;
  }
  return <OperatorMonitor viewer={{ email: server.auth.email }} />;
}
