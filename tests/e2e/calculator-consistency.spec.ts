import { expect, test } from "@playwright/test";

import {
  calculatorGroups,
  calculatorRegistry,
} from "../../lib/calculator-registry";

for (const group of calculatorGroups) {
  test(
    group +
      " calculators show the purpose, inputs and reachable results in reading order",
    async ({ page }) => {
      for (const { slug } of calculatorRegistry.filter(
        (item) => item.group === group,
      )) {
        await page.goto("/calculators/" + slug);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(
          page.getByRole("heading", { name: "What this calculator does" }),
        ).toBeVisible();
        await expect(
          page.getByText("In words:", { exact: true }).first(),
        ).toBeVisible();
        const navigation = page.getByRole("navigation", {
          name: "Calculator sections",
        });
        const inputs = page.locator("#calculator-workspace");
        const results = page.locator("#calculator-results");
        await expect(
          inputs.getByRole("group", {
            name: "Calculator controls and results",
          }),
        ).not.toHaveAttribute("disabled", "");
        const order = await page.evaluate(() => {
          const workspace = document.querySelector(
            "#calculator-workspace fieldset",
          )!;
          const first = workspace.firstElementChild!.getBoundingClientRect();
          const second = workspace.lastElementChild!.getBoundingClientRect();
          return {
            width: workspace.getBoundingClientRect().width,
            overflow:
              document.documentElement.scrollWidth >
              document.documentElement.clientWidth,
            beside:
              second.left >= first.right &&
              Math.abs(first.top - second.top) < 2,
            below: second.top >= first.bottom,
          };
        });
        expect(order.overflow, slug).toBe(false);
        expect(order.width > 864 ? order.beside : order.below, slug).toBe(true);
        const diagram = page.locator("#calculator-diagram");
        const links = navigation.getByRole("link");
        await expect(links).toHaveCount((await diagram.count()) ? 3 : 2);
        for (const [name, target] of [
          ["results", results],
          ["inputs", inputs],
        ] as const) {
          const link = navigation.getByRole("link", {
            name: "Jump to " + name,
          });
          await link.focus();
          await link.press("Enter");
          await expect(target).toBeFocused();
          await expect(target).toBeInViewport();
          const top = await target.evaluate(
            (el) => el.getBoundingClientRect().top,
          );
          const bar = await navigation.boundingBox();
          expect(top, slug).toBeGreaterThanOrEqual(
            (bar?.y ?? 0) + (bar?.height ?? 0) - 1,
          );
        }
      }
    },
  );
}

test("a blank sky rate stops the calculation and links back to the affected input", async ({
  page,
}) => {
  await page.goto("/calculators/exposure-snr");
  const results = page.locator("#calculator-results");
  const sky = page.getByRole("spinbutton", { name: "Sky background rate" });
  await sky.fill("");
  await expect(sky).toHaveAttribute("aria-invalid", "true");
  await expect(results.getByRole("definition")).toHaveCount(0);
  await page.getByRole("link", { name: "Jump to results" }).click();
  await results
    .getByRole("button", { name: "Edit Sky background rate" })
    .click();
  await expect(sky).toBeFocused();
  await sky.fill("0");
  await expect(results.getByRole("definition").first()).toBeVisible();
  await expect(sky).toHaveAttribute("aria-invalid", "false");
});

test("section links stay in reach on phones and leave desktop controls unobstructed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/calculators/field-of-view");
  const jumps = page.getByRole("navigation", { name: "Calculator sections" });
  await expect(jumps).toHaveCSS("position", "static");
  const camera = page.locator('section[aria-labelledby="camera-title"]');
  await expect(camera).toBeVisible();
  const reset = camera
    .getByRole("button", { name: /Restore .* preset/ })
    .first();
  await reset.evaluate((el) => el.scrollIntoView({ block: "start" }));
  await expect(reset).toBeInViewport({ ratio: 1 });
  await expect(jumps).not.toBeInViewport();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(jumps).toHaveCSS("position", "sticky");
  await jumps.getByRole("link", { name: "Jump to results" }).click();
  await expect(page.locator("#calculator-results")).toBeFocused();
  await expect(jumps).toBeInViewport({ ratio: 1 });
});

test("related tools stay available beside the reference on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/calculators/field-of-view");
  const related = page.getByRole("navigation", { name: "Related calculators" });
  const toggle = related.getByRole("button", { name: "Related" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await related.getByRole("link", { name: "Mosaic Planning" }).click();
  await expect(page).toHaveURL(/calculators\/mosaic-planning/);
});

test("academic view removes presentation-only dark surfaces", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("astrotools.view-mode.v1", "academic"),
  );
  await page.goto(
    "/equipment?v=1&t=_manual&tm=manual&fm=direct&f=600&a=80&fr=7.5&c=_manual&cm=manual&cg=physical-dimensions&sw=23.5&sh=15.7&px=3.76&rw=6250&rh=4176&b=1",
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-view-mode",
    "academic",
  );
  const darkDiagramAncestors = await page
    .getByRole("img", { name: /two-dimensional .* line diagram/i })
    .evaluate((element) => {
      const dark: string[] = [];
      let current: HTMLElement | null = element as HTMLElement;
      while (current && current.tagName !== "MAIN") {
        const background = getComputedStyle(current).backgroundColor;
        const match = background.match(
          /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/,
        );
        if (match) {
          const alpha = match[4] === undefined ? 1 : Number(match[4]);
          if (
            alpha > 0.25 &&
            Number(match[1]) + Number(match[2]) + Number(match[3]) < 260
          )
            dark.push(background);
        }
        current = current.parentElement;
      }
      return dark;
    });
  expect(darkDiagramAncestors).toEqual([]);

  await page.goto("/calculators/field-of-view");
  // The new document restores the saved mode after hydration, just as Equipment does.
  await expect(page.locator("html")).toHaveAttribute(
    "data-view-mode",
    "academic",
  );
  const darkControlAncestors = await page
    .getByRole("slider", { name: "Display zoom" })
    .evaluate((element) => {
      const dark: string[] = [];
      let current: HTMLElement | null = element as HTMLElement;
      while (current && current.tagName !== "MAIN") {
        const background = getComputedStyle(current).backgroundColor;
        const match = background.match(
          /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/,
        );
        if (match) {
          const alpha = match[4] === undefined ? 1 : Number(match[4]);
          if (
            alpha > 0.25 &&
            Number(match[1]) + Number(match[2]) + Number(match[3]) < 260
          )
            dark.push(background);
        }
        current = current.parentElement;
      }
      return dark;
    });
  expect(darkControlAncestors).toEqual([]);
  await expect(
    page.getByRole("button", { name: "Switch to presentation view" }),
  ).toBeVisible();
  await expect(
    page.locator('meta[name="theme-color"][data-astrotools-view-mode]'),
  ).toHaveAttribute("content", "#ffffff");
});
