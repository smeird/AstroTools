import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import {
  calculatorGroups,
  calculatorRegistry,
} from "../../lib/calculator-registry";
import { openWorkspace } from "./workspace-navigation";

test("the initial page shows results before controls accept edits", async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  try {
    await page.goto("/calculators/modifier-effects");
    await expect(page.getByText("700 mm", { exact: false })).toBeVisible();
    await expect(
      page.getByRole("spinbutton", { name: "Modifier factor" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Search calculators" }),
    ).toBeDisabled();
    await page.goto("/compare");
    await expect(page.getByLabel("First equipment bookmark")).toBeDisabled();
    await expect(page.getByLabel("Second equipment bookmark")).toBeDisabled();
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/equipment");
    await page.getByRole("link", { name: "Jump to inputs" }).click();
    const configuration = page.getByRole("group", {
      name: "Equipment configuration",
    });
    await expect(configuration).toBeFocused();
    await expect(
      configuration.getByRole("spinbutton", { name: "Native focal length" }),
    ).toBeDisabled();
    await expect(page.getByLabel("Rig name")).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Copy equipment URL" }),
    ).toBeDisabled();
  } finally {
    await page.close();
  }
});

test("the workspace reaches every calculator, indicates the current page and closes after navigation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  const nav = await openWorkspace(page);
  await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  for (const group of calculatorGroups) {
    const button = nav.getByRole("button", { name: group });
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    for (const item of calculatorRegistry.filter((c) => c.group === group)) {
      const tool = nav.getByRole("link", { name: item.name, exact: true });
      await expect(tool).toHaveAttribute("href", `/calculators/${item.slug}`);
      expect((await tool.boundingBox())?.height).toBeGreaterThanOrEqual(43.99);
    }
  }
  await nav.getByRole("link", { name: "Storage Volume" }).click();
  await expect(
    page.getByRole("heading", { name: "Storage Volume", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await openWorkspace(page);
  await expect(
    nav.getByRole("link", { name: "Storage Volume" }),
  ).toHaveAttribute("aria-current", "page");
  await nav.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByRole("button", { name: "Recent" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("main").getByRole("link", { name: "Storage Volume" }),
  ).toBeVisible();
});

test("the keyboard finder handles no matches, cancellation and navigation", async ({
  page,
}) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Search calculators" });
  await expect(trigger).toBeEnabled();
  await trigger.focus();
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search calculators" });
  const input = dialog.getByRole("searchbox");
  await expect(input).toBeFocused();
  await input.fill("zzzzzz");
  await expect(dialog.getByRole("status")).toContainText("No matches");
  await input.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(input).toHaveValue("");
  await input.fill("pixel scale");
  // Native close events from an earlier session can arrive after reopening.
  await dialog.dispatchEvent("close", { bubbles: false });
  await expect(input).toHaveValue("pixel scale");
  await input.press("ArrowDown");
  const result = dialog.getByRole("link", { name: /Resolution & Sampling/ });
  await expect(result).toBeFocused();
  await result.press("Enter");
  await expect(page).toHaveURL(/calculators\/resolution-and-sampling/);
  await expect(dialog).toBeHidden();
});

test("Enter from the search box opens the first match and leaves the calculator usable", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search calculators" }).click();
  const input = page.getByRole("searchbox");
  await input.fill("pixel scale");
  await input.press("Enter");
  await expect(page).toHaveURL(/calculators\/resolution-and-sampling/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "Jump to inputs" }).click();
  await expect(page.locator("#calculator-workspace")).toBeFocused();
});

test("the compact sidebar and mobile drawer preserve keyboard access", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  const expand = page.getByRole("button", { name: "Expand sidebar" });
  await expect(expand).toBeVisible();
  await page.getByRole("button", { name: "Acquisition" }).click();
  const drawer = page.getByRole("dialog", { name: "Navigation" });
  await drawer.dispatchEvent("close", { bubbles: false });
  await expect(
    drawer.getByRole("link", { name: "Exposure & SNR" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expand.click();
  await page.setViewportSize({ width: 360, height: 800 });
  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.focus();
  await menu.press("Enter");
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
});

test("dashboard has accessible landmarks and controls in both views", async ({
  page,
}) => {
  await page.goto("/");
  for (const mode of ["presentation", "academic"]) {
    if (mode === "academic")
      await page
        .getByRole("button", { name: "Switch to academic view" })
        .click();
    const scan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(scan.violations).toEqual([]);
  }
});
