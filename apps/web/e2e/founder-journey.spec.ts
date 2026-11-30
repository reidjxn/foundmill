import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { LONG, UUID, dismissCoachmarks, inboxRow, PLAN_NOTE, settled, signIn } from "./helpers";

/**
 * A new founder's whole first path on one project (Launch S32): sign in → shape an idea → Take charge → the plan note
 * and the Chief of Staff's build note → the plan approved → the page drafted, then published at its Foundmill address →
 * one round of work → a first real outcome (the page live: a signed-out visitor reads it, and Today counts it). The
 * other specs cover each step on its own project; this one chains them, so a seam between two steps shows here.
 *
 * Two targets, one spec, so they cannot drift:
 * - local (default): the PGlite mock stack, signed in through the dev bypass.
 * - JOURNEY_TARGET=production (.github/workflows/journey-production.yml, playwright.production.config.ts): foundmill.com
 *   as the test account. The founder sends the sign-in code by hand (Turnstile is passed in person, never by this
 *   spec) and starts the run with it; the spec checks the code with Supabase (`verifyOtp`, which the bot check does not
 *   cover) and hands the browser the session cookies the web's own client would have written. The project is a test
 *   project (`businesses.is_test`, from the api's TEST_USER_IDS): out of every count, and the gateway sends nothing
 *   from it outside TEST_OUTBOUND_DOMAINS. It is archived at the end.
 *
 * The idea has no software to build, so the Chief of Staff's build note is a report with no button: the run never
 * starts a Lovable build or an engineering build, and never presses anything that spends beyond one round of work.
 */

const PRODUCTION = process.env.JOURNEY_TARGET === "production";
/** One round of work on live models can take minutes on production. */
const ROUND = PRODUCTION ? 15 * 60_000 : LONG;
const IDEA = "Handmade soy candles with forest scents, sold at weekend markets in my town.";
/** The Chief of Staff's report for an idea with nothing to build (packages/agents `build-choice.ts`). */
const NO_APP_REPORT = "No separate app needed: your page covers it";

/**
 * Production sign-in from the code the founder had sent to the test address. Supabase's `verifyOtp` through
 * @supabase/ssr writes its session cookies through `setAll`; those exact cookies go to the browser, as the web's own
 * browser client would have stored them.
 */
async function signInWithCode(context: BrowserContext, baseURL: string): Promise<void> {
  const env = (name: string): string => {
    const value = process.env[name];
    if (!value) throw new Error(`${name} is not set: the production journey needs it (journey-production.yml)`);
    return value;
  };
  const written: { name: string; value: string; options: { path?: string; maxAge?: number; sameSite?: boolean | "lax" | "strict" | "none"; secure?: boolean } }[] = [];
  const supabase = createServerClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    cookies: { getAll: () => [], setAll: (cookies) => void written.push(...cookies) },
  });
  const { error } = await supabase.auth.verifyOtp({ email: env("JOURNEY_EMAIL"), token: env("JOURNEY_CODE"), type: "email" });
  expect(error?.message ?? null, "the sign-in code was accepted (it is single-use and expires 15 minutes after it was sent)").toBeNull();
  expect(written.length, "Supabase wrote the session cookies").toBeGreaterThan(0);
  const sameSite = (s: unknown): "Lax" | "Strict" | "None" => (s === "strict" ? "Strict" : s === "none" ? "None" : "Lax");
  await context.addCookies(
    written.map((c) => ({
      name: c.name,
      value: c.value,
      url: baseURL,
      sameSite: sameSite(c.options.sameSite),
      secure: baseURL.startsWith("https:"),
      ...(c.options.maxAge ? { expires: Math.floor(Date.now() / 1000) + c.options.maxAge } : {}),
    })),
  );
}

async function signInForJourney(page: Page, baseURL: string): Promise<void> {
  if (!PRODUCTION) return signIn(page);
  await signInWithCode(page.context(), baseURL);
  await page.goto("/new");
  // The runbook has the test account's profile saved once by hand, so the journey starts at the doors.
  await expect(page, "the test account is signed in and has its founder profile (docs/DEPLOY.md, the production journey)").toHaveURL(/\/new$/, { timeout: LONG });
}

/** Opens a decision note from the Inbox and presses its recommended option (the first button when none is marked). */
async function approveNote(page: Page, bid: string, subject: string): Promise<void> {
  await page.goto(`/b/${bid}/inbox`);
  await settled(page);
  await dismissCoachmarks(page);
  const row = inboxRow(page, subject);
  await expect(row, `the Inbox lists "${subject}"`).toBeVisible({ timeout: ROUND });
  await row.click();
  const item = page.getByTestId("inbox-item");
  await expect(item).toHaveAttribute("data-type", "decision", { timeout: LONG });
  const options = page.getByTestId("decision-bar").getByRole("group", { name: "Options" });
  const recommended = options.locator("button[data-recommended]").first();
  await dismissCoachmarks(page);
  await ((await recommended.count()) ? recommended : options.getByRole("button").first()).click();
  await expect(item).toHaveAttribute("data-state", "answered", { timeout: LONG });
}

async function visitor(browser: Browser): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  return { context, page: await context.newPage() };
}

test.describe("a new founder's first path, end to end", () => {
  test.describe.configure({ mode: "serial" });

  test("sign in, shape an idea, take charge, approve the plan, publish the page, run one round, see the first real outcome", async ({ page, browser, baseURL }) => {
    test.setTimeout(PRODUCTION ? 40 * 60_000 : 300_000);
    const origin = baseURL ?? "http://localhost:3000";
    const name = `${PRODUCTION ? "Journey Test" : "Journey"} ${Date.now().toString(36)}`;

    // 1. Sign in.
    await signInForJourney(page, origin);

    // 2. Shape an idea: the founder's own words, taken as written.
    await page.goto("/new/ideate");
    await dismissCoachmarks(page);
    await page.getByRole("textbox", { name: "Brief" }).fill(IDEA);
    await page.getByTestId("use-my-idea").click();
    const dialog = page.getByTestId("write-dialog");
    await expect(dialog).toBeVisible({ timeout: LONG });
    await dialog.getByTestId("write-title").fill(name);
    await dialog.getByTestId("write-submit").click();
    await page.waitForURL(/\/new\/commit\/[0-9a-f-]+/, { timeout: ROUND });

    // 3. Take charge: lands on the new project's Today.
    await expect(page.getByTestId("commit-form")).toBeVisible({ timeout: LONG });
    await page.getByLabel(/Business name/).fill(name);
    await page.getByTestId("take-charge").click();
    await page.waitForURL(new RegExp(`/b/${UUID}/today`), { timeout: LONG });
    const bid = page.url().match(new RegExp(`/b/(${UUID})/today`))![1]!;
    test.info().annotations.push({ type: "project", description: bid });

    try {
      await expect(page.getByTestId("today-screen")).toBeVisible({ timeout: LONG });

      // 4 and 6. The drafting ends with the plan note, the page note and the Chief of Staff's build note: for this idea a
      // report (nothing to build), so no build is started from it.
      await page.goto(`/b/${bid}/inbox`);
      await expect(inboxRow(page, PLAN_NOTE)).toBeVisible({ timeout: ROUND });
      await expect(inboxRow(page, "Your project's page is ready")).toBeVisible({ timeout: ROUND });
      await expect(inboxRow(page, NO_APP_REPORT)).toBeVisible({ timeout: ROUND });

      // 5. The plan approved with one press.
      await approveNote(page, bid, PLAN_NOTE);

      // 4. The page the team drafted, checked and published from Needs you.
      await page.goto(`/b/${bid}/today`);
      const check = page.getByTestId("needs-you").getByRole("button", { name: "Check it and publish" });
      await expect(async () => {
        await page.reload();
        await expect(check).toBeVisible({ timeout: 10_000 });
      }).toPass({ timeout: ROUND });
      await dismissCoachmarks(page);
      await check.click();
      await page.waitForURL(new RegExp(`/b/${bid}/d/[^/]+/public-page$`), { timeout: LONG });
      await settled(page);
      await dismissCoachmarks(page);
      const editor = page.getByTestId("public-page-editor");
      await expect(editor).toBeVisible({ timeout: LONG });
      await expect(editor.getByLabel(/One-line pitch/)).not.toHaveValue("");
      await editor.getByRole("button", { name: "Publish", exact: true }).click();
      await page.getByRole("dialog").getByTestId("page-confirm-publish").click();
      await expect(page.getByTestId("page-state")).toHaveText(/Live since/, { timeout: LONG });
      const pagePath = new URL((await page.getByTestId("page-url").innerText()).trim()).pathname;
      expect(pagePath).toMatch(/^\/p\/[a-z0-9-]{3,40}$/);

      // 7. One round of work: Continue starts it, and the button comes back once it has finished.
      await page.goto(`/b/${bid}/today`);
      await expect(page.getByTestId("today-screen")).toBeVisible({ timeout: LONG });
      await dismissCoachmarks(page);
      const continueButton = page.locator("[data-continue-state]").first();
      await expect(continueButton).toHaveAttribute("data-continue-state", "idle", { timeout: ROUND });
      await continueButton.click();
      // The local stack is one process on PGlite with no Temporal, orchestrator or gateway (apps/web/e2e/README.md), so
      // there the press writes one note and says the team cannot run; on production a real round must start.
      const started = page.getByText(/round of work \d* ?(started|resumed)|the round of work (started|resumed)|already running/i).first();
      const unreachable = page.getByText("The team cannot run right now: the orchestrator is not reachable").first();
      await expect(PRODUCTION ? started : started.or(unreachable)).toBeVisible({ timeout: LONG });
      test.info().annotations.push({ type: "round", description: (await started.isVisible()) ? "a round of work ran" : "no orchestrator on this stack: the round was not run" });
      await expect(async () => {
        await page.reload();
        await expect(page.locator("[data-continue-state]").first()).toHaveAttribute("data-continue-state", "idle", { timeout: 10_000 });
      }).toPass({ timeout: ROUND, intervals: [5_000, 15_000, 30_000] });

      // 8. The first real outcome: the page is live at its Foundmill address, for a signed-out visitor on a phone…
      const guest = await visitor(browser);
      try {
        const res = await guest.page.goto(pagePath);
        expect(res?.status(), `${pagePath} answers 200 signed out`).toBe(200);
        await expect(guest.page.locator("[data-project-page]")).toBeVisible({ timeout: LONG });
        await expect(guest.page.getByRole("heading", { level: 1 })).not.toBeEmpty();
      } finally {
        await guest.context.close();
      }
      // …and Today counts it. Simulated results never count, so nothing the mock round did adds to it.
      await page.goto(`/b/${bid}/today`);
      await expect(async () => {
        await page.reload();
        await expect(page.getByTestId("week-outcomes-headline")).toHaveText(/^This week: \d+ real outcomes?$/, { timeout: 10_000 });
      }).toPass({ timeout: LONG });
      await expect(page.getByTestId("week-outcomes-detail")).toContainText(/^Your page went live/);

      // After the run, on production: the project's address sent nothing. The gateway already refuses anything outside
      // TEST_OUTBOUND_DOMAINS; any send at all in one round is unexpected, so it fails the run for a person to read.
      if (PRODUCTION) {
        await page.goto(`/b/${bid}/settings/integrations`);
        const count = page.getByTestId("platform-mail-count");
        if (await count.waitFor({ timeout: LONG }).then(() => true, () => false)) await expect.soft(count, "the test project's address sent nothing").toHaveText(/^0 of /);
      }
    } finally {
      if (PRODUCTION) await archiveProject(page, bid, name);
    }
  });
});

/**
 * Production only: the test project is archived (Settings › Danger zone), which stops its agents and takes it off the
 * switcher, so the next run starts clean. Permanent deletion is not scheduled here: it asks for a sign-in within the
 * last 10 minutes (`REAUTH_WINDOW_MS`), and the run is longer than that. The founder deletes archived test projects
 * from Your businesses › Archived businesses when they want (docs/DEPLOY.md, the production journey).
 */
async function archiveProject(page: Page, bid: string, name: string): Promise<void> {
  await page.goto(`/b/${bid}/settings/danger`);
  await dismissCoachmarks(page);
  await page.getByRole("button", { name: `Archive ${name}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Archive" }).click();
  await page.waitForURL(/\/businesses#archived$/, { timeout: LONG });
}
