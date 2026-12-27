import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import {
  calculatorGroups,
  calculatorRegistry,
} from "@/lib/calculator-registry";
import { CalculatorFinder } from "@/features/calculator-discovery/components/calculator-finder";

import HomePage from "./page";

beforeEach(() => localStorage.clear());

describe("dashboard", () => {
  it("offers equipment setup and one starting tool per discipline", () => {
    render(<HomePage />);
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    expect(
      screen.getByRole("heading", { level: 1, name: "Dashboard" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Set up equipment" }),
    ).toHaveAttribute("href", "/equipment");
    expect(
      screen.getByRole("link", { name: "View all 23 calculators" }),
    ).toHaveAttribute("href", "/find");
    expect(screen.getAllByRole("listitem")).toHaveLength(
      calculatorGroups.length,
    );
    for (const group of calculatorGroups)
      expect(screen.getByText(group)).toBeVisible();
  });

  it("includes modifiers and binning in the saved rig summary", async () => {
    localStorage.setItem(
      "astrotools.equipment-workspace.v1",
      "v=1&n=Garden+Rig&f=600&a=80&px=3.76&b=2&m=manual:manual:reducer:0.7&unknown=ignored",
    );
    render(<HomePage />);
    expect(await screen.findByText("420 mm")).toBeVisible();
    expect(screen.getByText("3.69″/px")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Edit equipment" }).getAttribute("href"),
    ).not.toContain("unknown");
  });

  it("lets a visitor star and unstar a tool without leaving the dashboard", async () => {
    const user = userEvent.setup();
    render(<HomePage />);
    await user.click(
      screen.getByRole("button", { name: "Add Field of View to favourites" }),
    );
    await user.click(screen.getByRole("button", { name: "Favourites" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Field of View" })).toHaveAttribute(
      "href",
      "/calculators/field-of-view",
    );
    await user.click(
      screen.getByRole("button", {
        name: "Remove Field of View from favourites",
      }),
    );
    expect(screen.getByText("No favourites yet")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Recent" }));
    expect(screen.getByText("No recent calculators")).toBeVisible();
  });

  it("discards malformed saved data and shows valid recent tools once", async () => {
    localStorage.setItem("astrotools.favourite-calculators.v1", "{}");
    localStorage.setItem(
      "astrotools.recent-calculators.v1",
      JSON.stringify(["unknown", "sensor-tilt", "sensor-tilt"]),
    );
    render(<HomePage />);
    expect(
      await screen.findByRole("link", { name: "Sensor Tilt" }),
    ).toHaveAttribute("href", "/calculators/sensor-tilt");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});

describe("calculator directory", () => {
  it("links every registered calculator and combines search with a discipline filter", async () => {
    const user = userEvent.setup();
    render(<CalculatorFinder />);
    for (const item of calculatorRegistry) {
      expect(screen.getByRole("link", { name: item.name })).toHaveAttribute(
        "href",
        `/calculators/${item.slug}`,
      );
    }
    const search = screen.getByRole("searchbox");
    await user.type(search, "pixel scale");
    expect(screen.getAllByRole("article")[0]).toHaveTextContent(
      "Resolution & Sampling",
    );
    await user.clear(search);
    await user.selectOptions(
      screen.getByLabelText("Discipline"),
      "Image quality",
    );
    expect(screen.getAllByRole("article")).toHaveLength(
      calculatorRegistry.filter((item) => item.group === "Image quality")
        .length,
    );
    await user.type(screen.getByRole("searchbox"), "storage");
    expect(screen.getByText("No matches")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getAllByRole("article")).toHaveLength(
      calculatorRegistry.length,
    );
  });
});
