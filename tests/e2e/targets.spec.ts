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
  await page.goto("/targets#target=m42-orion-nebula");
  await expect(
    page.getByRole("heading", { name: /M42 · Orion Nebula/ }),
  ).toBeInViewport();
  await page.goBack();
  await expect(page.getByLabel("Width (°)")).toHaveValue("2");
  await page.getByRole("button", { name: "Preview field" }).click();
  await expect(
    page.getByRole("heading", { name: /Custom field/ }),
  ).toBeInViewport();
  await page.getByRole("button", { name: "Edit custom field" }).click();
  await expect(page.getByLabel("Right ascension (°)")).toBeFocused();
  await page.getByRole("button", { name: "Preview field" }).click();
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

test("catalogue links open the matching preview and support browser history", async ({
  page,
}) => {
  await page.goto("/targets#target=m42-orion-nebula");
  const preview = page.getByRole("region", { name: "Target preview" });
  const orion = preview.getByRole("heading", { name: /M42 · Orion Nebula/ });
  const andromeda = preview.getByRole("heading", { name: /M31 · Andromeda/ });
  await expect(preview).toBeFocused();
  await expect(orion).toBeInViewport();
  await expect(
    preview.getByRole("link", { name: "Frame target" }),
  ).toHaveAttribute(
    "href",
    "/calculators/field-of-view#target=m42-orion-nebula",
  );
  await page.goto("/targets#target=m31-andromeda-galaxy");
  await expect(andromeda).toBeInViewport();
  await page.goBack();
  await expect(orion).toBeInViewport();
  await page.goForward();
  await expect(andromeda).toBeInViewport();
});

test("narrow screens can return to the selected row and open a new result by keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto("/targets#target=m42-orion-nebula");
  const preview = page.getByRole("region", { name: "Target preview" });
  await expect(preview).toBeFocused();
  await page.getByRole("button", { name: "Back to results" }).click();
  const result = page.getByRole("button", {
    name: /M42 · Orion Nebula/,
    pressed: true,
  });
  await expect(result).toBeFocused();
  await expect(result).toBeInViewport({ ratio: 0.95 });
  const search = page.getByRole("searchbox", { name: "Search targets" });
  await search.fill("M45");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/targets$/);
  await expect(preview).toBeFocused();
  await expect(
    preview.getByRole("heading", { name: /M45 · Pleiades/ }),
  ).toBeInViewport();
});
