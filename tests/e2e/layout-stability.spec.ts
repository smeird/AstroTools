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
