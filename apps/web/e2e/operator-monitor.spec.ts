import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { LONG, signIn, signInAs } from "./helpers";

/**
 * The launch monitor (/operator/monitor, Launch S31): the operator (the dev founder in this stack, OPERATOR_USER_IDS)
 * sees the platform key's state, the figures with spend marked Estimate, and the sessions panel at 1280 px; anyone else
 * gets the plain not-found page and never the monitor.
 */
test.describe("operator monitor", () => {
  test("the operator sees the monitor; anyone else gets not found", async ({ browser }) => {
    test.setTimeout(LONG * 4);
    const op = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await op.newPage();
    await signIn(page);
    await page.goto("/operator/monitor");
    const monitor = page.getByTestId("operator-monitor");
    await expect(monitor).toBeVisible({ timeout: LONG });
    await expect(page.getByTestId("monitor-billing")).toBeVisible({ timeout: LONG });
    await expect(monitor.getByText("Sign-ups today")).toBeVisible();
    await expect(monitor.getByText("With a real outcome this week")).toBeVisible();
    await expect(page.getByTestId("monitor-spend-today")).toContainText(/Estimate/i);
    await expect(monitor.getByText("Sessions in the last 24 hours")).toBeVisible();
    await op.close();

    const other = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const p2 = await other.newPage();
    await signInAs(p2, randomUUID(), "/home");
    await p2.goto("/operator/monitor");
    await expect(p2.getByTestId("operator-monitor")).toHaveCount(0);
    await expect(p2.getByText(/not found/i).first()).toBeVisible({ timeout: LONG });
    await other.close();
  });
});
