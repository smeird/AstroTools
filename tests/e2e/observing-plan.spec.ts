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
