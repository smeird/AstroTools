import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("saved rigs can be duplicated, switched, renamed, compared and removed", async ({
  page,
}) => {
  await page.goto("/equipment");
  await page.getByLabel("Rig name").fill("Garden rig");
  await page.getByRole("button", { name: "Save rig", exact: true }).click();
  await expect(
    page.getByText("Saved Garden rig to My Rigs in this browser."),
  ).toBeVisible();
  await page.getByRole("link", { name: "View saved rigs" }).click();
  const garden = page.getByRole("article", { name: "Garden rig", exact: true });
  await expect(garden).toContainText("Active");
  await garden.getByRole("button", { name: "Duplicate" }).click();
  await garden.getByLabel("Duplicate rig").fill("Hilltop");
  await garden.getByRole("button", { name: "Save name" }).click();
  const hill = page.getByRole("article", { name: "Hilltop", exact: true });
  await hill.getByRole("button", { name: "Use rig" }).click();
  await expect(hill).toContainText("Active");
  await hill.getByRole("button", { name: "Rename" }).click();
  await hill.getByLabel("Rename rig").fill("Remote");
  await hill.getByRole("button", { name: "Save name" }).click();
  await page.reload();
  const remote = page.getByRole("article", { name: "Remote" });
  await expect(remote).toContainText("Active");
  const scan = await new AxeBuilder({ page }).analyze();
  expect(
    scan.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    ),
  ).toEqual([]);
  await page.getByRole("link", { name: "Compare saved rigs" }).click();
  await page.getByLabel("First saved rig").selectOption({ label: "Remote" });
  await page
    .getByLabel("Second saved rig")
    .selectOption({ label: "Garden rig" });
  await expect(
    page.getByRole("columnheader", { name: "Remote" }),
  ).toBeVisible();
  await expect(
    page.getByRole("columnheader", { name: "Garden rig" }),
  ).toBeVisible();
  await page.goto("/rigs");
  await garden.getByRole("button", { name: "Delete" }).click();
  await garden.getByRole("button", { name: "Confirm deletion" }).click();
  await expect(garden).toHaveCount(0);
  await expect(remote).toBeVisible();
});
test("night vision survives navigation and can be turned off on mobile", async ({
  page,
}) => {
  await page.goto("/");
  const button = page.getByRole("button", {
    name: "Night vision",
    exact: true,
  });
  await button.click();
  await page.goto("/calculators/field-of-view");
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("html")).toHaveAttribute("data-view-mode", "night");
  await button.click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-view-mode",
    "presentation",
  );
});
test("opt-in offline package loads uncached pages and excludes user URLs", async ({
  context,
  page,
  browserName,
}, testInfo) => {
  test.skip(
    browserName !== "chromium" || testInfo.project.name !== "chromium",
    "Service worker emulation uses desktop Chromium",
  );
  test.setTimeout(90000);
  await page.goto("/offline");
  await page.getByRole("button", { name: "Download for offline use" }).click();
  await expect(
    page.getByRole("heading", { name: "Ready offline" }),
  ).toBeVisible({ timeout: 55000 });
  await page.goto("/equipment?v=1&n=PrivateName");
  await expect(page.getByLabel("Rig name")).toHaveValue("PrivateName");
  expect(
    await page.evaluate(async () => {
      for (const name of await caches.keys()) {
        for (const key of await (await caches.open(name)).keys()) {
          if (key.url.includes("PrivateName") || key.url.includes("/api/"))
            return false;
        }
      }
      return true;
    }),
  ).toBe(true);
  await context.setOffline(true);
  try {
    await page.goto("/");
    await page.getByRole("link", { name: "Plan tonight", exact: true }).click();
    await expect(page.locator("main h1")).toContainText(/tonight/i);
    await page.goto("/calculators/field-of-view");
    await expect(
      page.getByRole("slider", { name: "Display zoom" }),
    ).toBeEnabled();
    await page.goto("/targets");
    await expect(page.locator("main h1")).toBeVisible();
  } finally {
    await context.setOffline(false);
  }
  await page.goto("/offline");
  await page.getByRole("button", { name: "Remove download" }).click();
  await expect(page.getByText("Offline download removed.")).toBeVisible();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("astrotools.equipment-workspace.v1"),
    ),
  ).toContain("PrivateName");
});
