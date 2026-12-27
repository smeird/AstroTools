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
  const pages = page.getByRole("navigation", { name: "Equipment pages" });
  await pages.getByRole("link", { name: "Saved rigs", exact: true }).click();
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
  await pages.getByRole("link", { name: "Compare", exact: true }).click();
  const headers = page.getByRole("columnheader");
  await expect(headers).toHaveText(["Property", "Remote", "Garden rig"]);
  await page
    .getByLabel("First saved rig")
    .selectOption({ label: "Garden rig" });
  await page.getByLabel("Second saved rig").selectOption({ label: "Remote" });
  await expect(headers).toHaveText(["Property", "Garden rig", "Remote"]);
  await page.getByLabel("Differences only").check();
  await expect(page.getByText("All displayed properties match.")).toBeVisible();
  await page.goto("/rigs");
  await garden.getByRole("button", { name: "Delete" }).click();
  await garden.getByRole("button", { name: "Confirm deletion" }).click();
  await expect(garden).toHaveCount(0);
  await expect(remote).toBeVisible();
});

test("an unnamed setup can be compared with a bookmarked optical change", async ({
  page,
}) => {
  await page.goto("/compatibility");
  await page
    .getByRole("link", { name: "Add inputs for Image sampling" })
    .click();
  await expect(
    page.getByRole("button", { name: "Save rig", exact: true }),
  ).toBeEnabled();
  const bookmark = new URL(page.url());
  bookmark.searchParams.append("m", "manual:manual:reducer:0.8");
  await page
    .getByRole("navigation", { name: "Equipment pages" })
    .getByRole("link", { name: "Compare" })
    .click();
  await expect(
    page.getByRole("columnheader", { name: "Current setup" }),
  ).toBeVisible();
  await page.getByLabel("Second equipment bookmark").fill(bookmark.toString());
  await page.getByLabel("Differences only").check();
  await expect(page.getByRole("rowheader")).toHaveText(["Optical modifiers"]);
  await expect(page.getByRole("cell")).toHaveText(["—", "reducer 0.8×"]);
});

test("the equipment pages keep a mobile draft separate from its saved rig", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/equipment");
  const pages = page.getByRole("navigation", { name: "Equipment pages" });
  const current = pages.locator('a[aria-current="page"]');
  await expect(pages.getByRole("link")).toHaveText([
    "Current setup",
    "Saved rigs",
    "Compare",
    "Compatibility",
  ]);
  await expect(current).toHaveText("Current setup");
  await page.getByRole("link", { name: "Jump to inputs" }).click();
  await expect(
    page.getByRole("group", { name: "Equipment configuration" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Save rig", exact: true }).click();
  await expect(page.getByLabel("Rig name")).toBeFocused();
  await page.getByLabel("Rig name").fill("Garden");
  await page.getByLabel("Bortle class").selectOption("3");
  await page.getByRole("button", { name: "Save rig", exact: true }).click();
  await expect(
    page.getByText("Saved Garden to My Rigs in this browser."),
  ).toBeVisible();
  await page.getByLabel("Bortle class").selectOption("6");
  await pages.getByRole("link", { name: "Saved rigs" }).click();
  await expect(current).toHaveText("Saved rigs");
  await expect(page.getByText(/Your current setup differs/)).toBeVisible();
  await pages.getByRole("link", { name: "Compare" }).click();
  await expect(current).toHaveText("Compare");
  await page.getByLabel("Differences only").check();
  const table = page.getByRole("region", { name: "Rig comparison" });
  await expect(table.getByRole("columnheader")).toHaveText([
    "Property",
    "Current setup",
    "Garden",
  ]);
  await expect(table.getByRole("cell")).toHaveText(["6", "3"]);
  await page.getByLabel("Second equipment bookmark").fill("invalid");
  await expect(page.getByLabel("Second equipment bookmark")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await pages.getByRole("link", { name: "Compatibility" }).click();
  await expect(current).toHaveText("Compatibility");
  await expect(
    page.getByRole("link", { name: "Add inputs for Mount Payload" }),
  ).toHaveAttribute("href", "/calculators/mount-payload");
  await pages.getByRole("link", { name: "Current setup" }).click();
  await expect(page.getByLabel("Bortle class")).toHaveValue("6");
  await page.getByRole("link", { name: "Setup check" }).click();
  await expect(
    page.getByRole("complementary", { name: "Setup check" }),
  ).toBeFocused();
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
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/offline");
  const install = page.getByRole("heading", { name: "Install Astrotools" });
  const download = page.getByRole("button", {
    name: "Download for offline use",
  });
  await expect(download).toBeEnabled();
  const initialY = await install.evaluate(
    (heading) => heading.getBoundingClientRect().top,
  );
  await download.click();
  await expect(
    page.getByRole("heading", { name: "Ready offline" }),
  ).toBeVisible({ timeout: 55000 });
  await expect(
    page.getByRole("button", { name: "Refresh download" }),
  ).toBeVisible();
  expect(
    await install.evaluate((heading) => heading.getBoundingClientRect().top),
  ).toBeCloseTo(initialY, 0);
  await page.setViewportSize({ width: 1280, height: 720 });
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
