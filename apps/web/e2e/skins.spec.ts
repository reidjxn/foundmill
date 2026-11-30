import { expect, test, type Page } from "@playwright/test";
import { devApi, LEDGERLY_BUSINESS_ID, LONG, openBusiness, settingsScreen, settled, toast } from "./helpers";

/**
 * Settings › Preferences › Skins (founder, Nov 30, 2026): the signed-in person picks Classic or Pastel. Pastel is a token
 * set stamped on the root (`<html data-skin="pastel">`): the canvas token changes at once with no reload, the choice
 * survives a reload (the head script stamps it before the first paint), holds in another project, and never reaches a
 * public page. The dev founder is shared by every spec, so the skin found before is put back after.
 */
type Skin = "classic" | "pastel";

const canvas = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim().toLowerCase());

async function setSkin(playwright: Parameters<typeof devApi>[0], skin: Skin) {
  const api = await devApi(playwright);
  const res = await api.post("/trpc/founder.preferences.update", { data: { json: { skin } } });
  expect(res.ok(), await res.text()).toBe(true);
  await api.dispose();
}

test.describe("settings › preferences: skins", () => {
  let before: Skin = "classic";

  test.beforeAll(async ({ playwright }) => {
    const api = await devApi(playwright);
    const res = await api.get("/trpc/founder.preferences.guidance");
    expect(res.ok(), `founder.preferences.guidance answered ${res.status()}`).toBe(true);
    before = ((await res.json()) as { result: { data: { json: { skin?: Skin } } } }).result.data.json.skin ?? "classic";
    await api.dispose();
    await setSkin(playwright, "classic");
  });

  test.afterAll(async ({ playwright }) => {
    await setSkin(playwright, before);
  });

  test("Pastel applies at once, survives a reload, holds in another project and stays off a public page", async ({ page }) => {
    await openBusiness(page, "settings/preferences");
    const screen = settingsScreen(page);
    const panel = screen.getByTestId("skins-panel");
    await expect(panel).toBeVisible({ timeout: LONG });
    await expect(screen.getByRole("radio", { name: "Classic", exact: true })).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("html")).not.toHaveAttribute("data-skin", /.+/);
    expect(await canvas(page)).toBe("#08090c");

    await screen.getByRole("radio", { name: "Pastel", exact: true }).click();
    await expect(toast(page, "Pastel skin")).toBeVisible({ timeout: LONG });
    await expect(page.locator("html")).toHaveAttribute("data-skin", "pastel");
    expect(await canvas(page)).toBe("#f7f5fb");

    // A reload stamps it before the first paint (the head script reads the cookie), then the account confirms it.
    await page.reload();
    await expect(page.getByTestId("app-shell")).toBeVisible({ timeout: LONG });
    await settled(page);
    await expect(page.locator("html")).toHaveAttribute("data-skin", "pastel");
    await expect(screen.getByRole("radio", { name: "Pastel", exact: true })).toHaveAttribute("aria-checked", "true", { timeout: LONG });

    // Another project: the skin is the person's.
    await page.goto(`/b/${LEDGERLY_BUSINESS_ID}/today`);
    await expect(page.getByTestId("app-shell")).toBeVisible({ timeout: LONG });
    await expect(page.locator("html")).toHaveAttribute("data-skin", "pastel");

    // A public page keeps its own look, whoever visits it.
    await page.goto("/p/no-such-project-here");
    await expect(page.locator("html")).not.toHaveAttribute("data-skin", /.+/);
    expect(await canvas(page)).toBe("#08090c");

    // Back to Classic: the attribute goes.
    await page.goto(`/b/${LEDGERLY_BUSINESS_ID}/settings/preferences`);
    await settled(page);
    await screen.getByRole("radio", { name: "Classic", exact: true }).click();
    await expect(toast(page, "Classic skin")).toBeVisible({ timeout: LONG });
    await expect(page.locator("html")).not.toHaveAttribute("data-skin", /.+/);
  });
});
