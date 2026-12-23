import { expect, type Page, test } from "@playwright/test";

const opticsCalculators = [
  ["modifier-effects", "Focal transformation"],
  ["resolution-and-sampling", "Diffraction and sampling"],
  ["sensor-tilt", "Sensor plane tilt"],
  ["backfocus-spacing", "Mechanical back-focus stack"],
  ["guiding-ratio", "Imaging and guiding scales"],
  ["dew-heater", "Dew-control geometry"],
  ["field-of-view", "Field geometry"],
] as const;

const charts = {
  sky: [
    ["polar-alignment-drift", "Polar drift geometry"],
    ["mosaic-planning", "Mosaic overlap grid"],
    ["plate-solving-scale", "Solver search geometry"],
    ["imaging-window", "Altitude and darkness window"],
    ["atmospheric-extinction", "Atmospheric light path"],
    ["drizzle-planner", "Dithered sampling grid"],
    ["field-rotation", "Rotating field edge"],
  ],
  capture: [
    ["exposure-snr", "Signal and noise accumulation"],
    ["storage-volume", "Capture data flow"],
    ["optimal-sub-exposure", "Exposure envelope"],
    ["integration-planner", "Integration accumulation"],
    ["filter-exposure-planner", "Channel time allocation"],
    ["star-saturation", "Pixel-well filling"],
    ["guiding-exposure", "Guide cadence envelope"],
    ["calibration-frames", "Master-frame combination"],
    ["autofocus-planning", "Focus-curve sampling"],
  ],
} as const;

const calculators = [...opticsCalculators, ...charts.sky, ...charts.capture];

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

async function selectEdgeHD(page: Page) {
  const telescope = page.getByRole("combobox", { name: "Telescope preset" });
  await telescope.fill("EdgeHD 11");
  await page.getByRole("option", { name: /Celestron EdgeHD 11-inch/i }).click();
}

async function selectRasa(page: Page) {
  const telescope = page.getByRole("combobox", { name: "Telescope preset" });
  await telescope.fill("RASA 11");
  await page
    .getByRole("option", { name: /Rowe-Ackermann Schmidt Astrograph 11/i })
    .click();
}

async function addHyperStar(page: Page) {
  await page
    .getByRole("combobox", { name: "Modifier preset" })
    .fill("HyperStar");
  await page.getByRole("option", { name: /HyperStar.*EdgeHD 1100/i }).click();
  await page.getByRole("button", { name: "Add selected modifier" }).click();
}

test("an EdgeHD switches between rear and front focus and shares the HyperStar setup", async ({
  page,
  browser,
}) => {
  await page.goto("/equipment");
  const ready = { name: /View all calculations/ };
  await expect(page.getByRole("link", ready)).toBeVisible();
  await selectEdgeHD(page);
  const drawing = page.locator("[data-optical-family] svg");
  const frontCamera = '[data-camera-position="front"]';
  await expect(
    drawing.locator('[data-light-path="catadioptric"]'),
  ).toBeVisible();
  await expect(drawing.locator(frontCamera)).toHaveCount(0);

  await addHyperStar(page);
  await expect(drawing.locator('[data-light-path="hyperstar"]')).toBeVisible();
  await expect(drawing.locator(frontCamera)).toHaveCount(1);
  await expect(drawing).not.toContainText(/secondary/i);
  await expect(page).toHaveURL(/fastar-hyperstar-f-2-edgehd-1100/);
  expect(
    await drawing.evaluate(
      (svg) =>
        svg.getBoundingClientRect().width <= svg.parentElement!.clientWidth + 1,
    ),
  ).toBe(true);
  const bookmark = page.url();

  await page.getByRole("button", { name: /Remove .*HyperStar/i }).click();
  await expect(
    drawing.locator('[data-light-path="catadioptric"]'),
  ).toBeVisible();
  await expect(drawing.locator(frontCamera)).toHaveCount(0);

  await selectRasa(page);
  await expect(drawing.locator('[data-light-path="rasa"]')).toBeVisible();
  await expect(drawing.locator(frontCamera)).toHaveCount(1);
  await expect(drawing).not.toContainText(/secondary/i);

  const fresh = await browser.newContext({ viewport: page.viewportSize() });
  try {
    const restored = await fresh.newPage();
    await restored.goto(bookmark);
    await expect(restored.getByRole("link", ready)).toBeVisible();
    await expect(
      restored.locator('[data-light-path="hyperstar"]'),
    ).toBeVisible();
    await expect(restored.locator(frontCamera)).toHaveCount(1);
    await restored.goto(new URL("/", bookmark).href);
    await expect(restored.locator(frontCamera)).toHaveCount(1);
    await expect(restored.locator(frontCamera)).toBeVisible();
  } finally {
    await fresh.close();
  }
});

async function expectCalculatorOptics(
  page: Page,
  path: "catadioptric" | "hyperstar" | "rasa",
) {
  const drawing = page.locator("[data-calculator-diagram] svg");
  const camera = path === "catadioptric" ? "rear" : "front";
  await expect(drawing.locator(`[data-light-path="${path}"]`)).toBeVisible();
  const sensor = drawing.locator("[data-camera-position]");
  await expect(sensor).toHaveAttribute("data-camera-position", camera);
  await expect(sensor).toBeVisible();
}

test("Field of View updates the optical path as the telescope and HyperStar change", async ({
  page,
}) => {
  await page.goto("/calculators/field-of-view", { waitUntil: "networkidle" });
  await selectEdgeHD(page);
  await expectCalculatorOptics(page, "catadioptric");
  const sensor = page.locator('[data-optical-detail="field-of-view"]');
  await expect(sensor).toContainText("2,800 mm focal length");
  await addHyperStar(page);
  await expectCalculatorOptics(page, "hyperstar");
  await expect(sensor).toContainText("560 mm focal length");

  await page.goto("/calculators/modifier-effects");
  await expectCalculatorOptics(page, "hyperstar");
  await page.goto("/calculators/field-of-view");
  await expectCalculatorOptics(page, "hyperstar");
  await page.getByRole("button", { name: /Remove .*HyperStar/i }).click();
  await expectCalculatorOptics(page, "catadioptric");
  await selectRasa(page);
  await expectCalculatorOptics(page, "rasa");
  await page.goto("/calculators/modifier-effects");
  await expectCalculatorOptics(page, "rasa");
});

async function saveHyperStarRig(page: Page) {
  await page.goto("/equipment");
  await expect(page).toHaveURL(/[?&]v=1&/);
  await selectEdgeHD(page);
  await expect(page).toHaveURL(/edgehd-11-optical-tube-assembly/);
  const rearFocusLink = new URL(page.url());
  rearFocusLink.pathname = "/calculators/field-of-view";
  await addHyperStar(page);
  await expect(page).toHaveURL(/fastar-hyperstar-f-2-edgehd-1100/);
  return rearFocusLink.href;
}

test("optics calculators inherit the equipment diagram and respect a different shared field setup", async ({
  page,
}) => {
  const rearFocusLink = await saveHyperStarRig(page);

  for (const [slug] of opticsCalculators) {
    await page.goto(`/calculators/${slug}`);
    await expectCalculatorOptics(page, "hyperstar");
  }

  await page.goto(rearFocusLink, { waitUntil: "networkidle" });
  await expectCalculatorOptics(page, "catadioptric");
  await page.goto("/calculators/resolution-and-sampling");
  await expectCalculatorOptics(page, "catadioptric");
  await page.goto("/calculators/mosaic-planning");
  await expectCalculatorOptics(page, "catadioptric");
  await expect(
    page.locator("[data-calculator-diagram] figcaption"),
  ).not.toContainText(/HyperStar/i);
});

for (const [category, pages] of Object.entries(charts)) {
  test(`${category} charts automatically show the saved telescope alongside the original chart`, async ({
    page,
  }) => {
    await saveHyperStarRig(page);
    const figure = page.locator("[data-calculator-diagram]");
    for (const [slug, title] of pages) {
      await test.step(slug, async () => {
        await page.goto(`/calculators/${slug}`);
        await expectCalculatorOptics(page, "hyperstar");
        await expect(figure.getByText(/EdgeHD 11/i)).toBeVisible();
        await expect(
          figure.getByRole("heading", { name: title }),
        ).toBeVisible();
        await expect(figure.getByRole("img")).toHaveAccessibleName(title);
        await expect(
          figure.locator('svg[viewBox="0 0 640 200"]'),
        ).toBeVisible();
        await expect(figure.getByRole("button")).toHaveCount(0);
      });
    }
  });
}
