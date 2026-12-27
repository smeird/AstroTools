import { expect, type Page } from "@playwright/test";

export async function openWorkspace(page: Page, group?: string) {
  const menu = page.getByRole("button", { name: "Open navigation" });
  if (await menu.isVisible()) await menu.click();
  const nav = page.getByRole("navigation", { name: "Workspace" });
  await expect(nav).toBeVisible();
  if (group) {
    const button = nav.getByRole("button", { name: group });
    if ((await button.getAttribute("aria-expanded")) !== "true")
      await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
  }
  return nav;
}
