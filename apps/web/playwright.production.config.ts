import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

/**
 * The production journey (Launch S32): e2e/founder-journey.spec.ts against foundmill.com as the test account, from
 * .github/workflows/journey-production.yml only, started by the founder by hand (docs/DEPLOY.md, "The production
 * journey"). No server is started, no seed or global setup runs, nothing retries: a second try would spend a second
 * round of work, and the sign-in code works once.
 */
const CONTAINER_CHROMIUM = "/opt/pw-browsers/chromium";
const chromiumPath = process.env.FM_CHROMIUM ?? (existsSync(CONTAINER_CHROMIUM) ? CONTAINER_CHROMIUM : undefined);
process.env.JOURNEY_TARGET = "production";

export default defineConfig({
  testDir: "./e2e",
  testMatch: /founder-journey\.spec\.ts/,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: process.env.E2E_BASE_URL ?? "https://foundmill.com",
    viewport: { width: 1440, height: 900 },
    trace: "off",
    screenshot: "only-on-failure",
    launchOptions: chromiumPath ? { executablePath: chromiumPath } : undefined,
  },
});
