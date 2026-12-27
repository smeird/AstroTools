import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { CalculatorExplainer } from "./calculator-explainer";
import { EquipmentInheritanceNotice } from "./equipment-inheritance-notice";
import { ViewModeToggle } from "./view-mode-toggle";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.viewMode;
  document.documentElement.style.removeProperty("color-scheme");
  document
    .querySelector('meta[name="theme-color"][data-astrotools-view-mode]')
    ?.remove();
});
beforeEach(() => window.localStorage.clear());

describe("calculator explanation and equipment context", () => {
  it("presents the registered question and formula in plain language", () => {
    render(
      <CalculatorExplainer
        guidance="Use the effective imaging train."
        slug="resolution-and-sampling"
      />,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Resolution & Sampling" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "What this calculator does" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Am I over- or under-sampled?"),
    ).toBeInTheDocument();
    expect(screen.getByText("In words:")).toBeInTheDocument();
    expect(
      screen.getByText("Use the effective imaging train."),
    ).toBeInTheDocument();
  });

  it("keeps the reference available without a second calculator directory", async () => {
    const user = userEvent.setup();
    render(<CalculatorExplainer slug="field-of-view" />);
    expect(
      screen.getByRole("navigation", { name: "Related calculators" }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Mosaic Planning" })).toBeVisible();
    const summary = screen.getByText("About this calculation");
    const formula = screen.getByText("θ = 2 atan(d ÷ 2f)");
    expect(formula).not.toBeVisible();
    await user.click(summary);
    expect(formula).toBeVisible();
    expect(screen.getByText("Exact geometry")).toBeVisible();
    expect(screen.getByText("Focal length")).toBeVisible();
    expect(screen.getByText("Manufacturer specification")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Mosaic Planning" }),
    ).toHaveAttribute("href", "/calculators/mosaic-planning");
  });

  it("adds the current calculator to local favourites from its heading", async () => {
    const user = userEvent.setup();
    render(<CalculatorExplainer slug="field-of-view" />);
    await user.click(
      screen.getByRole("button", {
        name: "Add Field of View to favourites",
      }),
    );
    expect(
      screen.getByRole("button", {
        name: "Remove Field of View from favourites",
      }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(localStorage.getItem("astrotools.favourite-calculators.v1")).toBe(
      JSON.stringify(["field-of-view"]),
    );
  });

  it("keeps the input source summary and equipment action available as a rig loads", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <EquipmentInheritanceNotice
        appliedFields={["sensor width"]}
        equipmentLabel={null}
      />,
    );
    const summary = screen.getByText("Input sources").closest("summary");
    const link = screen.getByRole("link", { name: "My Equipment" });
    expect(link).toHaveAttribute("href", "/equipment");
    expect(screen.queryByTestId("shared-equipment")).toBeNull();

    rerender(
      <EquipmentInheritanceNotice
        appliedFields={["sensor width"]}
        equipmentLabel="Long field telescope"
        editEquipment
      />,
    );
    expect(
      screen.getByText("Saved rig · Long field telescope").closest("summary"),
    ).toBe(summary);
    expect(
      screen.getByRole("link", { name: "Edit these values in My Equipment" }),
    ).toBe(link);
    const details = screen.getByText("Applied from equipment: sensor width.");
    expect(details).not.toBeVisible();
    await user.click(screen.getByText("Saved rig · Long field telescope"));
    expect(details).toBeVisible();
    expect(screen.getByTestId("shared-equipment")).toHaveAttribute("open");
  });

  it("distinguishes inherited values from specialist-only measurements", () => {
    const { rerender } = render(
      <EquipmentInheritanceNotice
        appliedFields={["aperture", "pixel pitch"]}
        equipmentLabel="Garden Rig"
      />,
    );
    expect(screen.getByRole("note")).toHaveTextContent(
      "Applied from equipment: aperture, pixel pitch.",
    );

    rerender(
      <EquipmentInheritanceNotice
        appliedFields={[]}
        equipmentLabel="Garden Rig"
      />,
    );
    expect(screen.getByRole("note")).toHaveTextContent(
      "specialist measurements that are not stored",
    );
  });

  it("names the format-switch action and updates browser colour metadata", async () => {
    const user = userEvent.setup();
    render(<ViewModeToggle />);
    const button = await screen.findByRole("button", {
      name: "Switch to academic view",
    });
    await user.click(button);

    expect(
      screen.getByRole("button", { name: "Switch to presentation view" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement).toHaveAttribute(
      "data-view-mode",
      "academic",
    );
    expect(
      document.querySelector(
        'meta[name="theme-color"][data-astrotools-view-mode]',
      ),
    ).toHaveAttribute("content", "#ffffff");
  });
});
