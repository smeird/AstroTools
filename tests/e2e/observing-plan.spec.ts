import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("plans an observing night, saves a private snapshot and exports the queue", async ({
  page,
}) => {
  await page.goto("/planner?target=m31-andromeda-galaxy#sites");
  const sites = page.locator("#sites");
  await expect(
    sites.getByRole("heading", { name: "Observing sites" }),
  ).toBeVisible();
  await page.getByLabel("Evening date").fill("2026-12-27");
  await expect(page.getByLabel("Target", { exact: true })).toHaveValue(/M31/);
  await expect(page.locator("#tonight")).toContainText("6h 20m");
  await sites.getByLabel("Site name").fill("My hill");
  await sites.getByText("Local horizon profile").click();
  await sites.getByLabel("NW (°)", { exact: true }).fill("15");
  await sites.getByRole("button", { name: "Save site" }).click();
  await expect(sites.getByRole("status")).toContainText("Saved My hill");
  await page.getByRole("button", { name: "Add filter" }).click();
  await page.getByLabel("Filter 2").fill("OIII");
  await page.getByLabel("Session name").fill("Autumn in the hills");
  await page.getByRole("button", { name: "Save session" }).click();
  await expect(page.locator("#sessions")).toContainText("Autumn in the hills");
  expect(page.url()).not.toMatch(/hill|Autumn|OIII/);
  await page.reload();
  await page.getByRole("button", { name: "Open Autumn in the hills" }).click();
  await expect(page.locator("#tonight")).toBeFocused();
  await expect(page.getByLabel("Filter 2")).toHaveValue("OIII");
  await expect(sites.getByLabel("Site name")).toHaveValue("My hill");
  await expect(sites.getByLabel("NW (°)", { exact: true })).toHaveValue("15");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Ekos (.esq)" }).click();
  expect((await download).suggestedFilename()).toBe(
    "astrotools-2026-12-27.esq",
  );
  await page
    .getByRole("button", { name: "Delete session Autumn in the hills" })
    .click();
  await page.getByRole("button", { name: "Confirm deletion" }).click();
  await expect(
    page.getByRole("button", { name: "Open Autumn in the hills" }),
  ).toHaveCount(0);
});

test("night planning remains usable on a narrow screen with storage blocked", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, "getItem", {
      value: () => {
        throw new DOMException("Storage blocked", "SecurityError");
      },
    });
  });
  await page.goto("/planner#sky");
  await expect(page.locator("main")).toContainText("Local storage is blocked");
  await expect(page.locator("#sky")).toBeFocused();
  await page.getByLabel("Evening date").fill("2026-06-21");
  await expect(page.locator("#tonight")).toContainText(
    "No astronomical darkness",
  );
  await expect(page.locator("#session")).toContainText("0 of 60");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const severe = (await new AxeBuilder({ page }).analyze()).violations.filter(
    (v) => ["serious", "critical"].includes(v.impact ?? ""),
  );
  expect(severe).toEqual([]);
});

test("planner links keep unsaved changes and keyboard focus on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/planner?target=m31-andromeda-galaxy#sites");
  const nav = page.getByRole("navigation", { name: "Night planning" });
  const jump = async (label: string, id: string) => {
    const link = nav.getByRole("link", { name: label, exact: true });
    await link.press("Enter");
    const panel = page.locator("#" + id);
    await expect(panel).toBeFocused();
    await expect(panel.getByRole("heading", { level: 2 })).toBeInViewport();
    await expect(link).toHaveAttribute("aria-current", "location");
    await expect(nav).toBeInViewport();
  };
  await expect(page.locator("#sites")).toBeFocused();
  await expect(
    page
      .getByLabel("Time zone")
      .getByRole("option", { name: "UTC", exact: true }),
  ).toHaveCount(1);
  await page.getByLabel("Site name").fill("My hill");
  await jump("Exposures", "session");
  await expect(page.locator("#session")).toContainText("My hill");
  await page.getByLabel("Filter 1", { exact: true }).fill("OIII");
  await jump("Save & export", "exports");
  await expect(
    page.getByRole("button", { name: "Download CSV" }),
  ).toBeInViewport();
  await jump("Saved sessions", "sessions");
  await page.getByRole("link", { name: "Save this plan" }).click();
  await expect(page.locator("#exports")).toBeFocused();
  await jump("Visibility", "tonight");
  await page.getByLabel("Evening date").fill("2026-12-27");
  await jump("Moon & sky", "sky");
  await jump("Sites", "sites");
  await expect(page.getByLabel("Site name")).toHaveValue("My hill");
  await expect(page.getByLabel("Filter 1", { exact: true })).toHaveValue(
    "OIII",
  );
  await expect(page).toHaveURL(/planner\?target=m31-andromeda-galaxy#sites$/);
});

test("a new plan explains how to fix the queue before exporting", async ({
  page,
}) => {
  await page.goto("/planner");
  await page.getByRole("link", { name: "Plan exposures" }).click();
  await expect(page.locator("#session")).toBeFocused();
  await page.getByLabel("Filter 1", { exact: true }).fill("");
  await page.getByRole("link", { name: "Save & export" }).click();
  const exportsPanel = page.locator("#exports");
  await expect(exportsPanel).toBeFocused();
  await expect(
    exportsPanel.getByRole("button", { name: "Download CSV" }),
  ).toHaveCount(0);
  await exportsPanel.getByRole("link", { name: "Review exposures" }).click();
  await expect(page.locator("#session")).toBeFocused();
  await page.getByLabel("Filter 1", { exact: true }).fill("Ha");
  await expect(
    exportsPanel.getByRole("button", { name: "Download CSV" }),
  ).toBeEnabled();
});
