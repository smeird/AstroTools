import { expect, test } from "@playwright/test";

const calculators = [
  ["field-of-view", "Field geometry"],
  ["modifier-effects", "Focal transformation"],
  ["resolution-and-sampling", "Diffraction and sampling"],
  ["sensor-tilt", "Sensor plane tilt"],
  ["backfocus-spacing", "Mechanical back-focus stack"],
  ["guiding-ratio", "Imaging and guiding scales"],
  ["polar-alignment-drift", "Polar drift geometry"],
  ["exposure-snr", "Signal and noise accumulation"],
  ["mosaic-planning", "Mosaic overlap grid"],
  ["dew-heater", "Dew-control geometry"],
  ["storage-volume", "Capture data flow"],
  ["optimal-sub-exposure", "Exposure envelope"],
  ["integration-planner", "Integration accumulation"],
  ["filter-exposure-planner", "Channel time allocation"],
  ["star-saturation", "Pixel-well filling"],
  ["guiding-exposure", "Guide cadence envelope"],
  ["plate-solving-scale", "Solver search geometry"],
  ["imaging-window", "Altitude and darkness window"],
  ["atmospheric-extinction", "Atmospheric light path"],
  ["calibration-frames", "Master-frame combination"],
  ["drizzle-planner", "Dithered sampling grid"],
  ["field-rotation", "Rotating field edge"],
  ["autofocus-planning", "Focus-curve sampling"],
] as const;

test("every calculator has one relevant technical figure", async ({ page }) => {
  for (const [slug, title] of calculators) {
    await page.goto(`/calculators/${slug}`);

    const figures = page.locator("[data-calculator-diagram]");
    await expect(figures, `${slug} figure count`).toHaveCount(1);
    await expect(
      figures.getByRole("img"),
      `${slug} accessible image`,
    ).toHaveAccessibleName(title);
    await expect(figures.getByRole("heading", { name: title })).toBeVisible();
    const image = figures.getByRole("img");
    await expect(image).toHaveAccessibleDescription(/.+/);
    const clipped = await image.evaluate((svg) => {
      const imageBox = svg.getBoundingClientRect();
      return Array.from(svg.querySelectorAll("text"))
        .filter((label) => {
          const box = label.getBoundingClientRect();
          return (
            box.left < imageBox.left ||
            box.right > imageBox.right ||
            box.top < imageBox.top ||
            box.bottom > imageBox.bottom
          );
        })
        .map((label) => label.textContent);
    });
    expect(clipped, `${slug} labels outside the drawing`).toEqual([]);
  }
});

test("a technical figure does not widen a narrow calculator page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/calculators/mosaic-planning");

  await expect(
    page.locator('[data-calculator-diagram="mosaic-planning"]'),
  ).toBeVisible();
  const figure = page.locator('[data-calculator-diagram="mosaic-planning"]');
  const viewport = figure.getByRole("group", {
    name: "Mosaic overlap grid diagram viewport",
  });
  await viewport.focus();
  await expect(viewport).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => viewport.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  await expect
    .poll(() =>
      viewport.evaluate((element) => element.scrollWidth - element.clientWidth),
    )
    .toBeGreaterThan(0);
  const fit = figure.getByRole("checkbox", { name: "Fit diagram to screen" });
  await fit.check();
  await expect
    .poll(() =>
      viewport.evaluate((element) => element.scrollWidth - element.clientWidth),
    )
    .toBe(0);
  await fit.uncheck();
  await expect
    .poll(() =>
      viewport.evaluate((element) => element.scrollWidth - element.clientWidth),
    )
    .toBeGreaterThan(0);
  const hasHorizontalOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  expect(hasHorizontalOverflow).toBe(false);
});

test("the example train and framing tools use labelled diagrams", async ({
  page,
}) => {
  await page.goto("/");
  const example = page.getByRole("img", { name: "Imaging train diagram" });
  await expect(example).toBeVisible();
  await expect(example.locator("desc")).toContainText("Example refractor");
  await page.goto("/calculators/field-of-view");
  await expect(page.getByTestId("framing-orientation-mark")).toBeVisible();
  const frame = page.getByTestId("sensor-frame");
  await expect(frame).toBeVisible();
  await expect(frame.locator("..").locator("path")).toHaveCount(4);
  await page.getByRole("slider", { name: "Frame rotation" }).fill("35");
  await expect(frame.locator("..").locator("path").first()).toHaveAttribute(
    "transform",
    /rotate\(35\)/,
  );
});
