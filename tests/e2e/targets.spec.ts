import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";

test("find a target, keep it and carry the rotated footprint to the mosaic grid", async ({
  page,
}) => {
  await page.goto("/targets");
  const save = page.getByRole("button", { name: "Save target" });
  await expect(save).toBeEnabled();
  await page.getByRole("searchbox", { name: "Search targets" }).fill("NGC 224");
  await expect(
    page.getByRole("heading", { name: /M31 · Andromeda/ }),
  ).toBeVisible();
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await page.getByRole("button", { name: "Saved (1)" }).click();
  await expect(
    page.getByRole("link", { name: "Plan a session", exact: true }),
  ).toHaveAttribute("href", "/planner?target=m31-andromeda-galaxy");
  await page.getByRole("link", { name: "Frame target", exact: true }).click();
  const rotation = page.getByRole("slider", { name: "Frame rotation" });
  await expect(rotation).toBeEnabled();
  await page.getByRole("button", { name: /Apply best rotation/ }).click();
  await expect(rotation).toHaveValue("55");
  await page.getByRole("link", { name: "Plan a mosaic at 55°" }).click();
  const width = page.getByRole("spinbutton", { name: "Target width" });
  await expect(width).toBeEnabled();
  expect(Number(await width.inputValue())).toBeCloseTo(3.3255, 10);
  expect(
    Number(
      await page
        .getByRole("spinbutton", { name: "Target height" })
        .inputValue(),
    ),
  ).toBeCloseTo(1.179833, 10);
  await expect(page.getByText("2 × 1")).toBeVisible();
});

test("custom sky coordinates work on narrow screens with no account", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/targets");
  await expect(page.getByRole("button", { name: "Save target" })).toBeEnabled();
  await page.getByRole("button", { name: "Custom", exact: true }).click();
  await page.getByLabel("Right ascension (°)").fill("88.5");
  await page.getByLabel("Declination (°)").fill("-21.2");
  await page.getByLabel("Width (°)").fill("2");
  await page.getByLabel("Height (°)").fill("0.5");
  await page.getByRole("button", { name: "Preview field" }).click();
  await expect(
    page.getByRole("heading", { name: /Custom field/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    scan.violations.filter(
      (v) => v.impact === "serious" || v.impact === "critical",
    ),
  ).toEqual([]);
  await page.getByRole("link", { name: "Frame target", exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Astronomical target" }),
  ).toHaveValue(/Custom field/);
  await expect(page.getByTestId("target-footprint")).toHaveAttribute(
    "width",
    "2",
  );
  await expect(page.getByTestId("target-footprint")).toHaveAttribute(
    "height",
    "0.5",
  );
});
