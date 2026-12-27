import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fitsFrame } from "../fixtures/field-tools-fits";
import { SHARED_IMAGING_TRAIN_KEY } from "../../features/shared-equipment/telescope-selection";

async function checkPage(page: Page) {
  const layout = await page.locator("main").evaluate(() => ({
    width: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(layout.scroll).toBeLessThanOrEqual(layout.width);
  const result = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    result.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    ),
  ).toEqual([]);
}

test("power and mount readings are local, editable and validated", async ({
  page,
}) => {
  await page.goto("/calculators/power-budget");
  const results = page.locator("#calculator-results");
  await expect(results.getByRole("definition").first()).toHaveText("8 h");
  await expect(
    page
      .getByRole("group", { name: "Average device draw" })
      .getByRole("spinbutton"),
  ).toHaveCount(5);
  await page.getByRole("spinbutton", { name: "Rated capacity" }).fill("20");
  await expect(page.getByRole("status")).toContainText("falls short");
  await page.getByRole("button", { name: "Save measurements" }).click();
  await page.reload();
  await expect(
    page.getByRole("spinbutton", { name: "Rated capacity" }),
  ).toHaveValue("20");
  await checkPage(page);
  await page.getByRole("spinbutton", { name: "Battery voltage" }).clear();
  await page.getByRole("link", { name: "Jump to results" }).click();
  await expect(results).toBeFocused();
  await expect(results.getByRole("alert")).toContainText("highlighted");
  await expect(results.getByText("Estimated runtime")).toHaveCount(0);
  await results
    .getByRole("button", { name: /Edit battery voltage/i })
    .press("Enter");
  await expect(
    page.getByRole("spinbutton", { name: "Battery voltage" }),
  ).toBeFocused();
  await page.keyboard.type("12");
  await expect(results.getByRole("definition").first()).toHaveText("3.2 h");
  await page.goto("/calculators/mount-payload");
  await page
    .getByRole("spinbutton", { name: "Rated imaging payload" })
    .fill("5");
  await expect(page.getByRole("status")).toContainText(
    "Over the entered rating",
  );
  await expect(results.getByRole("definition").first()).toHaveText("-4.2 kg");
  await page.getByRole("button", { name: "Save measurements" }).click();
  await checkPage(page);
  await page.goto("/compatibility");
  await expect(page.getByRole("main")).toContainText("Over the entered rating");
  await checkPage(page);
});

test("filter checker inherits the active sensor and warns about corner clipping", async ({
  page,
}) => {
  await page.addInitScript(
    (key) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          rigName: "Test rig",
          telescopeLabel: "Scope",
          cameraLabel: "Camera",
          nativeFocalLengthMm: "800",
          effectiveFocalLengthMm: "600",
          apertureMm: "100",
          opticalMultiplier: "0.75",
          pixelSizeUm: "3.76",
          sensorWidthMm: "24",
          sensorHeightMm: "18",
          binningFactor: "1",
        }),
      ),
    SHARED_IMAGING_TRAIN_KEY,
  );
  await page.goto("/calculators/filter-compatibility");
  await expect(
    page.getByRole("spinbutton", { name: "Effective focal ratio" }),
  ).toHaveValue("6");
  await expect(
    page.getByRole("link", { name: /Edit these values/ }),
  ).toHaveAttribute("href", "/equipment");
  await expect(
    page.getByRole("spinbutton", { name: "Sensor width" }),
  ).not.toBeEditable();
  await page.getByRole("spinbutton", { name: "Filter to sensor" }).fill("18");
  await page.getByRole("spinbutton", { name: "Clear aperture" }).fill("31");
  await expect(page.getByRole("status")).toContainText(
    "Possible corner vignetting",
  );
  await expect(
    page.locator("#calculator-results").getByRole("definition").first(),
  ).toHaveText("33 mm");
  await page.getByRole("button", { name: "Save for this rig" }).click();
  await checkPage(page);
  await page.goto("/compatibility");
  await expect(page.getByRole("main")).toContainText(
    "Possible corner vignetting",
  );
  await expect(page.getByRole("main")).toContainText("Likely undersampled");
});

test("FITS analysis works offline, clears image results and rejects invalid files", async ({
  page,
  context,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto("/calculators/fits-analyser");
  await expect(page.locator("#calculator-results")).toHaveAccessibleName(
    "What to look for",
  );
  const picker = page.getByLabel("Choose or drop a FITS file");
  await expect(picker).toBeEnabled();
  // WebKit's offline emulation blocks even reads from an in-memory File.
  // Block HTTP and HTTPS there so the local File API is still available.
  const http = /^https?:/;
  if (browserName === "webkit")
    await page.route(http, (route) => route.abort());
  else await context.setOffline(true);
  try {
    await picker.setInputFiles({
      name: "synthetic-framename-without-spaces-that-needs-to-wrap.fits",
      mimeType: "application/fits",
      buffer: Buffer.from(
        fitsFrame({ extra: ["OBJECT  = 'FITS_SAMPLE_STAR'"] }),
      ),
    });
    const results = page.getByRole("region", { name: "Frame measurements" });
    await expect(results).toContainText("1.08 × 1.08");
    await expect(results.getByRole("definition").first()).toHaveText("4 px");
    await expect(page.getByText(/synthetic-framename/)).toBeVisible();
    await expect(results).toContainText("FITS_SAMPLE_STAR");
    const stored = await page.evaluate(() => JSON.stringify(localStorage));
    expect(stored).not.toContain("FITS_SAMPLE_STAR");
    expect(stored).not.toContain("synthetic-framename");
    await checkPage(page);
    await page.getByRole("button", { name: "Clear frame" }).click();
    await expect(picker).toBeFocused();
    await expect(results).toHaveCount(0);
    await expect(page.getByText(/synthetic-framename/)).toHaveCount(0);
    await picker.setInputFiles({
      name: "invalid.fits",
      mimeType: "application/fits",
      buffer: Buffer.from("broken"),
    });
    await expect(
      page.getByRole("alert").filter({ hasText: "Incomplete" }),
    ).toBeVisible();
    await expect(page.locator("#calculator-results")).toHaveAccessibleName(
      "Check the file",
    );
    await page.getByRole("link", { name: /Choose another file/ }).click();
    await expect(picker).toBeFocused();
  } finally {
    if (browserName === "webkit") await page.unroute(http);
    else await context.setOffline(false);
  }
});
