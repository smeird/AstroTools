import { expect, test, type Locator, type Page } from "@playwright/test";

import { SHARED_IMAGING_TRAIN_KEY } from "../../features/shared-equipment/telescope-selection";

const viewport = { width: 390, height: 844 };

function inputs(page: Page, path: string) {
  if (path === "/compare")
    return page.getByRole("textbox", { name: /equipment bookmark/ });
  return page.locator("#calculator-workspace").getByRole("spinbutton").first();
}

async function positions(controls: Locator) {
  const boxes = await Promise.all(
    (await controls.all()).map((input) => input.boundingBox()),
  );
  return boxes.map((box) => box && [Math.round(box.x), Math.round(box.y)]);
}

for (const hasSetup of [false, true]) {
  test(`mobile controls stay in place ${hasSetup ? "with" : "without"} a current setup`, async ({
    browser,
    page,
  }) => {
    // Measure the server HTML independently so a fast hydration cannot mask a shift.
    const initial = await browser.newPage({ viewport });
    await initial.route("**/_next/static/**/*.js", (route) => route.abort());
    await page.setViewportSize(viewport);
    try {
      if (hasSetup) {
        await page.goto("/equipment");
        await page.waitForFunction(
          (key) => localStorage.getItem(key) !== null,
          SHARED_IMAGING_TRAIN_KEY,
        );
      }
      for (const path of [
        "/compare",
        "/calculators/filter-compatibility",
        "/calculators/exposure-snr",
        "/calculators/integration-planner",
      ]) {
        await test.step(path, async () => {
          await Promise.all([initial.goto(path), page.goto(path)]);
          const before = inputs(initial, path);
          const after = inputs(page, path);
          await expect(before).toHaveCount(path === "/compare" ? 2 : 1);
          await expect(before.first()).toBeDisabled();
          await expect(before.last()).toBeInViewport();
          await expect(after.first()).toBeEnabled();
          if (hasSetup) {
            if (path === "/compare")
              await expect(
                page.getByRole("columnheader", { name: "Current setup" }),
              ).toBeVisible();
            else
              await expect(page.getByTestId("shared-equipment")).toContainText(
                "Saved rig",
              );
          }
          expect(await positions(after)).toEqual(await positions(before));
        });
      }
    } finally {
      await initial.close();
    }
  });
}

async function waitForPaint(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

// A result card can stay still while the unit or the next dimension jumps.
async function readingPositions(page: Page, marker: string) {
  return page.locator("#calculator-results :is(dd, b)").evaluateAll(
    (readings, marker) =>
      readings.flatMap((reading) => {
        const text = document.createTreeWalker(reading, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        while (text.nextNode()) {
          const start = text.currentNode.textContent!.indexOf(marker);
          if (start < 0) continue;
          range.setStart(text.currentNode, start);
          range.setEnd(text.currentNode, start + marker.length);
          const unit = range.getBoundingClientRect();
          return [[reading.getBoundingClientRect().left, unit.left, unit.top]];
        }
        return [];
      }),
    marker,
  );
}

for (const [slug, width, savedCompact] of [
  ["mosaic-planning", 1366, false],
  ["filter-compatibility", 1366, false],
  ["mosaic-planning", 1024, false],
  ["filter-compatibility", 1366, true],
] as const) {
  test(`desktop ${slug} readings stay aligned at ${width}px${savedCompact ? " with saved compact navigation" : ""}`, async ({
    page,
    browserName,
  }) => {
    const marker = slug === "mosaic-planning" ? "×" : "mm";
    const path = "/calculators/" + slug;
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/equipment");
    await page.waitForFunction(
      (key) => localStorage.getItem(key) !== null,
      SHARED_IMAGING_TRAIN_KEY,
    );
    if (savedCompact) {
      await page.getByRole("button", { name: "Collapse sidebar" }).click();
    }
    const scripts = "**/_next/static/**/*.js";
    const gate = Promise.withResolvers<void>();
    await page.route(scripts, async (route) => {
      await gate.promise;
      await route.continue();
    });
    const results = page.locator("#calculator-results");
    let initial, example;
    try {
      await page.goto(path, { waitUntil: "commit" });
      await expect(results).toBeVisible();
      await expect(inputs(page, path)).toBeDisabled();
      initial = await readingPositions(page, marker);
      example = await results.innerText();
      await waitForPaint(page);
    } finally {
      gate.resolve();
    }
    await expect(inputs(page, path)).toBeEnabled();
    await expect(page.getByTestId("shared-equipment")).toContainText(
      "Saved rig",
    );
    expect(await results.innerText()).not.toEqual(example);
    const restored = await readingPositions(page, marker);
    expect(initial).toHaveLength(marker === "×" ? 5 : 7);
    expect(restored).toHaveLength(initial.length);
    const before = initial.flat();
    restored.flat().forEach((coordinate, i) => {
      expect(coordinate).toBeCloseTo(before[i]!, 0);
    });
    if (browserName === "chromium") {
      // Also catch movement within a reading, such as the arcminute mark.
      await waitForPaint(page);
      const shifts = await page.evaluate(() => {
        const observer = new PerformanceObserver(() => {});
        observer.observe({ type: "layout-shift", buffered: true });
        const records = observer.takeRecords();
        observer.disconnect();
        return records.map((entry) => entry.toJSON());
      });
      expect(shifts).toEqual([]);
    }
  });
}
