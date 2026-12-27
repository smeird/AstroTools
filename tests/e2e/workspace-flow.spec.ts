import { expect, test } from "@playwright/test";
import { openWorkspace } from "./workspace-navigation";
import AxeBuilder from "@axe-core/playwright";
import { calculatorGroups } from "../../lib/calculator-registry";

test("all six disciplines fit at laptop height and compact mode survives reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  const workspace = page.getByRole("navigation", { name: "Workspace" });
  for (const name of calculatorGroups)
    await expect(workspace.getByRole("button", { name })).toBeInViewport({
      ratio: 1,
    });
  await expect(
    workspace.getByRole("link", { name: "Offline access" }),
  ).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(workspace.getByText("All calculators")).toBeVisible();
});

test("Back restores calculator filters and the quantity index searches separately", async ({
  page,
}) => {
  await page.goto("/find");
  const search = page.getByRole("searchbox");
  await expect(search).toBeEnabled();
  await page.getByLabel("Discipline").selectOption({ label: "Image quality" });
  await search.fill("pixel scale");
  expect(new URL(page.url()).search).toBe("");
  await page
    .getByRole("article")
    .getByRole("link", { name: "Resolution & Sampling" })
    .click();
  await expect(
    page.getByRole("navigation", { name: "Related calculators" }),
  ).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue("pixel scale");
  await expect(page.getByLabel("Discipline")).toHaveValue("Image quality");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByRole("article")).toHaveCount(27);
  await page.getByRole("button", { name: "Quantity index" }).click();
  await search.fill("arcsec/pixel");
  await page.reload();
  await expect(search).toHaveValue("arcsec/pixel");
  const filtered = page.url();
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await skip.focus();
  await skip.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await expect(page).toHaveURL(filtered);
  await expect(search).toHaveValue("arcsec/pixel");
  const list = page.getByRole("list", { name: "Quantity index" });
  await expect(
    list.getByRole("link", { name: /Pixel scale.*Field of View/ }),
  ).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
  await page.getByRole("button", { name: "Calculators", exact: true }).click();
  await page.getByRole("button", { name: "Clear filters" }).click();
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(scan.violations).toEqual([]);
});

test("quick search jumps to objects and planner sections, including on the same page", async ({
  page,
}) => {
  await page.goto("/");
  async function open(term: string) {
    await page.getByRole("button", { name: "Search calculators" }).click();
    const input = page.getByRole("dialog").getByRole("searchbox");
    await input.fill(term);
    await input.press("Enter");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await open("ngc 224");
  await expect(
    page.locator('[id="target=m31-andromeda-galaxy"]'),
  ).toBeFocused();
  await open("M 42");
  await expect(page.locator('[id="target=m42-orion-nebula"]')).toBeFocused();
  await open("sites");
  await expect(page.locator("#sites")).toBeFocused();
  await open("SQM");
  await expect(page.locator("#sky")).toBeFocused();
  await open("compare rigs");
  await expect(page).toHaveURL(/\/compare$/);
  await expect(
    page
      .getByRole("navigation", { name: "Equipment pages" })
      .getByRole("link", { name: "Compare" }),
  ).toHaveAttribute("aria-current", "page");
});

test("the footer and sidebar return to the top of the selected directory", async ({
  page,
}) => {
  await page.goto("/find");
  const footer = page.getByRole("contentinfo");
  const index = footer.getByRole("link", { name: "Quantity index" });
  await index.focus();
  await index.press("Enter");
  const toggle = page.getByRole("button", { name: "Quantity index" });
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(toggle).toBeInViewport();
  const nav = await openWorkspace(page);
  await nav.getByRole("link", { name: "All calculators" }).click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(
    page.getByRole("heading", { name: "All calculators" }),
  ).toBeInViewport();
});
