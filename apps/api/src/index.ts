/**
 * @foundmill/api — Hono + tRPC (docs/ARCHITECTURE.md §13).
 *
 * Boot: load env → build deps → shutdown handlers → fetch Supabase's signing keys (and every 5 minutes after, auth.ts
 * `keepKeysFresh`) → with SIGNUP_ALLOWLIST, read Supabase's "Confirm email" setting (and every 10 minutes after, never
 * awaited: services/confirm-email.ts) → log every private service address still on localhost in staging or production → run migrations in
 * one transaction under pg_advisory_xact_lock(7461, 1) (idempotent; exit 1 when the lock is not granted within
 * MIGRATION_LOCK_TIMEOUT_MS; keep serving if the db is down) → open the database pool's connections and keep them open
 * (a `select 1` per connection every minute, packages/db `keepPoolWarm`) → supervise the outbox relay
 * (started once Redis answers PING, retried with a capped backoff until it does: services/relay.ts) → listen on PORT
 * (fallback API_PORT) on host "::" (Railway private network is IPv6-only, §17) → give agents without a persona key one,
 * in the background (services/persona-backfill.ts; logged, never blocks) → with SEED_ON_BOOT, build the demo
 * businesses in the background (services/seed-on-boot.ts). SIGTERM/SIGINT: stop accepting connections, let in-flight
 * requests and streamed answers finish, stop the relay, close Temporal, Redis and the database pool, exit 0, all within
 * SHUTDOWN_TIMEOUT_MS (docs/DEPLOY.md §3 "Redeploys and shutdown").
 */
import { serve } from "@hono/node-server";
import { closeDb, isMigrationLockTimeout, keepPoolWarm, migrateDb, schemaReady, watchPoolOrExit, type Db, type PoolWarmer, type PoolWatchdog } from "@foundmill/db";
import { loadEnv, servicePort } from "@foundmill/shared";
import { drainHttpServer, flushLog, onShutdown } from "@foundmill/shared/shutdown";
import { installTelemetry } from "@foundmill/shared/telemetry";
import { createApp } from "./app";
import type { KeyRefresher } from "./auth";
import { createApiDeps, type ApiDeps, type SchemaState } from "./context";
import type { ApiRedis } from "./services/redis";
import { createPushNotifier, type PushNotifier } from "./services/push/notifier";
import { superviseOutboxRelay, type RelaySupervisor } from "./services/relay";
import { monitorWorker, type WorkerMonitor } from "./services/worker-health";
import { onWorkerAlert, startOperatorAlerts } from "./services/operator-alerts";
import { seedOnBoot } from "./services/seed-on-boot";
import { startIdeaBoxSweep } from "./services/idea-box";
import { startShowcaseSweep } from "./services/showcase";
import { startTeamCallSweep } from "./services/team-call-sweep";
import { DEMO_ROLL_BOOT_WAIT_MS, demoRollForwardEnabled, startDemoRollForward } from "./services/demo-roll-forward";
import { notifyEmailEnabled, startNotifyEmail } from "./services/push/email-pass";
import { backfillDefaultSkillsOnBoot } from "./services/default-skills-backfill";
import { backfillPersonasOnBoot } from "./services/persona-backfill";
import { startWorkflowReconciler } from "./services/workflow-reconcile";

export { createApp } from "./app";
export { createApiDeps, createContextFactory, createTestContext, type ApiDeps, type Context } from "./context";
export { appRouter, createCaller, type AppRouter, type RouterInputs, type RouterOutputs } from "./router";

/** `pglite:` / `pglite://` URLs select the embedded driver (packages/db `createDb`); everything else is postgres.js. */
export const isPgliteUrl = (url: string): boolean => /^pglite:/i.test(url);

export interface MigrateOnBootOptions {
  /** Called with 1 when the migration lock is not granted in time (default `process.exit`). */
  exit?: (code: number) => void;
}

/**
 * Apply pending migrations with packages/db `migrateDb`.
 * - Postgres: one transaction under `pg_advisory_xact_lock(7461, 1)`, so the lock cannot outlive the migration on
 *   Supabase's transaction pooler (or when this process dies); the wait is bounded by MIGRATION_LOCK_TIMEOUT_MS. When
 *   the lock is not granted in time this logs who holds it and exits 1: Railway restarts the boot instead of the deploy
 *   hanging before "api listening".
 * - PGlite: no lock (one process per data directory).
 * Any other failure (database unreachable, a migration error) is logged and the api keeps serving, but not ready: main()
 * then gives /health a schema probe, so a deployment whose migration failed never takes traffic (WP-11 T2).
 */
export async function migrateOnBoot(deps: ApiDeps, options: MigrateOnBootOptions = {}): Promise<boolean> {
  if (!deps.env.DATABASE_URL) return false;
  const driver = isPgliteUrl(deps.env.DATABASE_URL) ? "pglite" : "postgres";
  const lockTimeoutMs = deps.env.MIGRATION_LOCK_TIMEOUT_MS;
  try {
    const result = await migrateDb(deps.db, { lockTimeoutMs });
    deps.log.info({ driver, applied: result.applied.length, total: result.total, latest: result.applied.at(-1) ?? null }, "migrations applied");
    return true;
  } catch (err) {
    if (isMigrationLockTimeout(err)) {
      deps.log.error(
        { driver, lockTimeoutMs, phase: err.phase, holders: err.holders, err: err.message },
        `${err.phase === "deadlock" ? "migration aborted by a deadlock with another connection" : `migration lock not granted within ${Math.round(lockTimeoutMs / 1000)} s`}; exiting with code 1 so the platform restarts this boot (docs/DEPLOY.md §3 "Migrations at boot")`,
      );
      await flushLog(deps.log as Parameters<typeof flushLog>[0]);
      (options.exit ?? ((code: number) => process.exit(code)))(1);
      return false;
    }
    deps.log.error({ err: (err as Error).message, driver }, "migrations failed; serving, but /health answers 503 until every migration is applied, so this deployment will not pass its health check");
    return false;
  }
}

/**
 * /health's schema probe after a failed migrateOnBoot (WP-11 T2): asks schemaReady on each call until it is ready, then
 * remembers it. Never throws: an unreachable database is not ready, with nothing counted.
 */
export function schemaProbe(db: Db, check: (db: Db) => Promise<{ applied: number; expected: number; ready: boolean }> = schemaReady): () => Promise<SchemaState> {
  let readySeen: SchemaState | null = null;
  return async () => {
    if (readySeen) return readySeen;
    try {
      const state = await check(db);
      if (state.ready) readySeen = state;
      return state;
    } catch {
      return { ready: false, applied: null, expected: null };
    }
  };
}

/**
 * Connections the api keeps open (of its pool of 10): Home's first batches alone ask for more than ten at once, and each
 * new connection to the pooler costs a TCP, TLS and SCRAM handshake, about 250 ms in production (audit api-db F1).
 */
export const WARM_CONNECTIONS = 8;

/** How long the persona backfill and the idea box sweep wait for the demo seed at boot before starting anyway. */
export const BOOT_WORK_WAIT_MS = 60_000;

/** Service addresses the api calls over the private network; each defaults to localhost, which is wrong once deployed. */
const PRIVATE_URLS = ["INGEST_URL", "GATEWAY_URL", "COMPOSER_URL"] as const;

/**
 * Staging and production: log an error for every service address still on its localhost default. Railway serves each
 * service on its own private domain (`http://<service>.railway.internal:<port>`, docs/DEPLOY.md §3), so a missing
 * INGEST_URL turned Settings › Integrations › Simulate into "ingest unreachable" with nothing in the logs to say why.
 */
export function warnLocalhostUrls(deps: Pick<ApiDeps, "env" | "log">): string[] {
  if (deps.env.APP_ENV !== "staging" && deps.env.APP_ENV !== "production") return [];
  const local = PRIVATE_URLS.filter((name) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(deps.env[name]));
  for (const name of local) deps.log.error({ variable: name, value: deps.env[name] }, `${name} is not set for ${deps.env.APP_ENV}: it still points at ${deps.env[name]}, which nothing serves in a deployed api (docs/DEPLOY.md §3)`);
  return local;
}

/**
 * Listen on `::` (Railway's private network is IPv6-only, ARCHITECTURE §17) and fall back to `0.0.0.0` on hosts
 * without IPv6 (EAFNOSUPPORT / EADDRNOTAVAIL), so local containers and CI boot the same binary.
 */
export function listen(app: ReturnType<typeof createApp>, port: number, deps: ApiDeps, hosts: readonly string[] = ["::", "0.0.0.0"]): Promise<ReturnType<typeof serve>> {
  const [hostname, ...rest] = hosts;
  if (!hostname) return Promise.reject(new Error("no address family available to listen on"));
  return new Promise((resolve, reject) => {
    let settled = false;
    const server = serve({ fetch: app.fetch, port, hostname }, (info) => {
      settled = true;
      deps.log.info({ port: info.port, hostname, env: deps.env.APP_ENV, integrations: deps.env.INTEGRATIONS_MODE, models: deps.env.MODEL_MODE }, "api listening");
      resolve(server);
    });
    server.once("error", (err: NodeJS.ErrnoException) => {
      if (settled) return;
      if ((err.code === "EAFNOSUPPORT" || err.code === "EADDRNOTAVAIL") && rest.length > 0) {
        deps.log.warn({ hostname, code: err.code }, "address family unavailable; falling back");
        server.close();
        listen(app, port, deps, rest).then(resolve, reject);
      } else reject(err);
    });
  });
}

export async function main(): Promise<void> {
  const env = loadEnv();
  // Traces to OTEL_EXPORTER_OTLP_ENDPOINT and error reports to SENTRY_DSN, when set (packages/shared telemetry.ts).
  const telemetry = installTelemetry("api", env);
  const deps = createApiDeps({ env });
  let server: ReturnType<typeof serve> | null = null;
  let relay: RelaySupervisor | null = null;
  let pushNotifier: PushNotifier | null = null;
  let reconciler: { stop(): void } | null = null;
  let demoRoller: { stop(): void } | null = null;
  let ideaSweep: { stop(): Promise<void> } | null = null;
  let showcaseSweep: { stop(): Promise<void> } | null = null;
  let teamCallSweep: { stop(): Promise<void> } | null = null;
  let notifyEmail: { stop(): Promise<void> } | null = null;
  let workerMonitor: WorkerMonitor | null = null;
  let operatorAlerts: { stop(): void } | null = null;
  let warmer: PoolWarmer | null = null;
  let watchdog: PoolWatchdog | null = null;
  // Fetched now and refreshed in the background: no request waits for Supabase's signing keys.
  if (deps.auth.devUserId) deps.log.warn({ userId: deps.auth.devUserId }, "DEV_AUTH_USER_ID is set: tokens are not verified (development/test only)");
  const keys: KeyRefresher | null = deps.auth.keepKeysFresh?.({ onError: (err) => deps.log.warn({ err: (err as Error)?.message }, "fetching Supabase's signing keys failed; retrying in 5 minutes (a token with an unknown key fetches them at once)") }) ?? null;
  // With SIGNUP_ALLOWLIST: is Supabase's "Confirm email" on? Read in the background; boot never waits for it.
  const confirmEmail = deps.confirmEmail?.start() ?? null;
  const dataApi = deps.dataApi?.start() ?? null;
  // Installed before the migration: a SIGTERM during boot still closes the pool (the migration transaction rolls back).
  const lifecycle = onShutdown({
    service: "api",
    log: deps.log,
    timeoutMs: env.SHUTDOWN_TIMEOUT_MS,
    steps: () => [
      {
        name: "drain http",
        run: async ({ remainingMs }) => {
          if (!server) return;
          // Leave five seconds of the budget for the closers below.
          const { forced } = await drainHttpServer(server, { timeoutMs: Math.max(0, remainingMs - 5_000) });
          if (forced > 0) deps.log.warn({ forced }, "api: connections still open at the drain deadline were cut");
        },
      },
      { name: "stop workflow reconciler", run: () => reconciler?.stop() },
      { name: "stop sample roll-forward", run: () => demoRoller?.stop() },
      { name: "stop idea box sweep", run: async () => ideaSweep?.stop() },
      { name: "stop showcase sweep", run: async () => showcaseSweep?.stop() },
      { name: "stop team call sweep", run: async () => teamCallSweep?.stop() },
      { name: "stop key refresh", run: () => keys?.stop() },
      { name: "stop confirm-email check", run: () => confirmEmail?.stop() },
      { name: "stop data-api check", run: () => dataApi?.stop() },
      { name: "stop pool warmer", run: () => warmer?.stop() },
      { name: "stop pool watchdog", run: () => watchdog?.stop() },
      { name: "stop outbox relay", run: () => relay?.stop() },
      { name: "stop push notifier", run: () => pushNotifier?.stop() },
      { name: "stop notify email", run: () => notifyEmail?.stop() },
      { name: "stop worker monitor", run: () => workerMonitor?.stop() },
      { name: "stop operator alerts", run: () => operatorAlerts?.stop() },
      { name: "close temporal", run: () => deps.temporal.close() },
      {
        name: "close redis",
        run: async () => {
          const redis = deps.redis as ApiRedis | null;
          if (redis && redis.status !== "end") await redis.quit().catch(() => redis.disconnect());
        },
      },
      { name: "close database", run: () => closeDb(deps.db) },
      { name: "flush telemetry", run: () => telemetry.shutdown() },
    ],
  });

  warnLocalhostUrls(deps);
  const migrated = await migrateOnBoot(deps);
  if (!migrated && env.DATABASE_URL) deps.health.schema = schemaProbe(deps.db);
  if (lifecycle.stopping) return;
  warmer = keepPoolWarm(deps.db, { connections: WARM_CONNECTIONS, onError: (err) => deps.log.warn({ err: (err as Error)?.message }, "warming the database pool failed; the next request opens its own connection") });
  // A pool that stops answering while the database answers outside it exits the process, and Railway restarts it with a
  // fresh pool (DECISIONS 2026-10-19 "The api's pool wedged for four hours"); its state is reported on /health.
  watchdog = watchPoolOrExit({ db: deps.db, url: env.DATABASE_URL ?? null, log: deps.log, service: "api", exit: (code) => void flushLog(deps.log as Parameters<typeof flushLog>[0]).finally(() => process.exit(code)) });
  // The relay's state is reported on /health, so the supervisor exists before the app does. Every batch it publishes is
  // also handed to the push notifier (the mobile app's phones, services/push), which never slows the relay down.
  pushNotifier = createPushNotifier(deps);
  relay = superviseOutboxRelay(deps, { onPublished: (events) => pushNotifier?.onPublished(events) });
  const app = createApp({ ...deps, relay, poolWatchdog: watchdog });
  const port = servicePort(env, "API_PORT");

  server = await listen(app, port, deps);
  // The demo seed may add a running vacation: the reconciler below runs after it.
  const seeded = migrated ? seedOnBoot(deps).catch(() => undefined) : Promise.resolve();
  // Boot's one-off database work runs one after another, not all at once beside the pool warmer (Nov 13, 2026: with
  // the idea box sweep added, every fresh boot's seed query hung for the life of the process, the pool saturated at
  // boot). The seed goes first; the persona backfill and the idea box sweep wait for it, at most BOOT_WORK_WAIT_MS, so a
  // seed that never answers is reported and never holds them back.
  const seedSettled = Promise.race([
    seeded.then(() => true),
    new Promise<false>((resolve) => setTimeout(() => resolve(false), BOOT_WORK_WAIT_MS).unref?.()),
  ]).then((settled) => {
    if (!settled && migrated && !lifecycle.stopping) deps.log.warn({ waitedMs: BOOT_WORK_WAIT_MS }, "SEED_ON_BOOT: the seed has not finished; starting the rest of boot's database work anyway");
  });
  const bootWork = seedSettled
    // Agents hired before 0067 get their persona keys (idempotent; failures are logged and never block).
    .then(() => (migrated && !lifecycle.stopping ? backfillPersonasOnBoot(deps) : undefined))
    // Agents hired before a release of role defaults get the ones they lack, never one a founder removed (WP-06 T6).
    .then(() => (migrated && !lifecycle.stopping ? backfillDefaultSkillsOnBoot(deps) : undefined))
    .catch(() => undefined);
  // The sample businesses roll forward with the calendar (DECISIONS 2026-11-10), after the seed and every hour after;
  // DEMO_ROLL_FORWARD=off turns it off. The reconciler below waits for the boot roll at most DEMO_ROLL_BOOT_WAIT_MS (a
  // seeded vacation's workflow then starts from its moved dates), never longer: real founders' workflows never queue
  // behind the sample.
  const rolled = seeded.then(() => {
    if (lifecycle.stopping || !migrated || !demoRollForwardEnabled(env)) return;
    const roller = startDemoRollForward(deps);
    demoRoller = roller;
    return Promise.race([roller.done, new Promise<void>((resolve) => setTimeout(resolve, DEMO_ROLL_BOOT_WAIT_MS).unref?.())]);
  });
  // The idea box's unclaimed cards are deleted after 7 days (90 on the waitlist), at boot and every hour (docs/IDEA_BOX.md).
  void bootWork.then(() => {
    if (migrated && !lifecycle.stopping) ideaSweep = startIdeaBoxSweep(deps);
    // Showcase videos (0103): asks that ran out, approvals that lapsed, clips to follow, founders who changed.
    if (migrated && !lifecycle.stopping) showcaseSweep = startShowcaseSweep(deps);
    // Team calls left open (no turn for 15 minutes) are ended and written up, every minute (services/team-call-sweep.ts).
    if (migrated && !lifecycle.stopping) teamCallSweep = startTeamCallSweep(deps);
  });
  // Email from Foundmill to a person (packages 1.5 and 5.1): a note that waited a day for their answer, at boot and every
  // hour; only with PLATFORM_MAIL_DOMAIN set, and NOTIFY_EMAIL=off turns it off. The gateway sends and counts.
  if (migrated && notifyEmailEnabled(env)) notifyEmail = startNotifyEmail(deps);
  // Every minute: is the orchestrator taking the work waiting on its task queues? An error line when it stops (SOAK-06).
  // The operator's alerts (Launch S31): stuck queues after 15 minutes, a billing refusal on the platform key, spend over
  // PLATFORM_SPEND_ALERT_USD; at most one email of each kind an hour.
  workerMonitor = monitorWorker({ temporal: deps.temporal, log: deps.log, taskQueue: env.TEMPORAL_TASK_QUEUE }, { onAlert: onWorkerAlert(deps) });
  operatorAlerts = startOperatorAlerts(deps);
  if (env.APP_ENV === "development") void deps.temporal.reachable().then((ok) => !ok && deps.log.warn({ address: env.TEMPORAL_ADDRESS }, "Temporal is unreachable: start it with `temporal server start-dev` (workflows will report queued: false until then)"));

  // Long-lived workflows (vacations, Automated mode) for rows that have none: started at boot and every few minutes.
  void rolled.then(() => {
    if (!lifecycle.stopping) reconciler = startWorkflowReconciler(deps);
  });
}

const invokedDirectly = process.argv[1]?.endsWith("src/index.ts") || process.argv[1]?.endsWith("api/src/index.ts");
if (invokedDirectly && process.env.VITEST === undefined) {
  void main();
}
