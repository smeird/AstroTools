import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { calculatorBySlug } from "@/lib/calculator-registry";

import {
  advancedCalculatorDefinitions,
  type AdvancedCalculatorKind,
} from "../advanced-calculator-definitions";
import { AdvancedCalculator } from "./advanced-calculator";

const kinds = Object.keys(
  advancedCalculatorDefinitions,
) as AdvancedCalculatorKind[];

describe("advanced calculator pages", () => {
  beforeEach(() => window.localStorage.clear());

  it("enables editing only after restoring the saved integration target", () => {
    const planner = <AdvancedCalculator kind="integration-planner" />;
    const html = new DOMParser().parseFromString(
      renderToStaticMarkup(planner),
      "text/html",
    );
    expect(
      html.querySelector('input[name="totalHours"]:disabled'),
    ).not.toBeNull();
    localStorage.setItem(
      "astrotools.integration-planner.settings.v1",
      JSON.stringify({ version: 1, values: { totalHours: "12" } }),
    );
    render(planner);
    const target = screen.getByLabelText("Target integration");
    expect(target).toBeEnabled();
    expect(target).toHaveValue(12);
  });

  it("keeps planning usable when browser storage is blocked", () => {
    const blocked = () => {
      throw new DOMException("Storage blocked", "SecurityError");
    };
    const read = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(blocked);
    const write = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(blocked);
    try {
      render(<AdvancedCalculator kind="integration-planner" />);
      const target = screen.getByLabelText("Target integration");
      expect(target).toBeEnabled();
      fireEvent.change(target, { target: { value: "10" } });
      expect(screen.getAllByText("200").length).toBeGreaterThan(0);
    } finally {
      read.mockRestore();
      write.mockRestore();
    }
  });

  it.each(kinds)(
    "renders %s with inputs, results, formula and diagram",
    (kind) => {
      const definition = advancedCalculatorDefinitions[kind];
      const { container } = render(<AdvancedCalculator kind={kind} />);
      expect(
        screen.getByRole("heading", {
          level: 1,
          name: calculatorBySlug(kind)!.name,
        }),
      ).toBeInTheDocument();
      const target = screen
        .getByRole("link", { name: "Jump to inputs" })
        .getAttribute("href");
      expect(container.querySelector(target!)).toContainElement(
        screen.getByLabelText(definition.fields[0]!.label),
      );
      expect(
        screen.getByRole("heading", { name: "Governing equation" }),
      ).toBeInTheDocument();
      expect(
        container.querySelector(`[data-calculator-diagram="${kind}"]`),
      ).toBeInTheDocument();
      expect(container.querySelector(`#${kind}-results`)).toHaveTextContent(
        definition.resultTitle,
      );
    },
  );

  it("labels whether the saved rig contributes fields", async () => {
    window.localStorage.setItem(
      "astrotools.shared.imaging-train.v1",
      JSON.stringify({
        version: 1,
        rigName: "Garden Rig",
        telescopeLabel: "Test telescope",
        cameraLabel: "Test camera",
        nativeFocalLengthMm: "600",
        effectiveFocalLengthMm: "420",
        apertureMm: "80",
        opticalMultiplier: "0.7",
        pixelSizeUm: "3.76",
        binningFactor: "2",
        sensorWidthMm: "23.5",
        sensorHeightMm: "15.7",
        resolutionWidthPx: "6250",
        resolutionHeightPx: "4176",
      }),
    );

    const { unmount } = render(
      <AdvancedCalculator kind="integration-planner" />,
    );
    expect(await screen.findByTestId("shared-equipment")).toHaveTextContent(
      "specialist measurements that are not stored",
    );
    unmount();

    render(<AdvancedCalculator kind="plate-solving-scale" />);
    expect(await screen.findByTestId("shared-equipment")).toHaveTextContent(
      "Applied from equipment: effective focal length, effective pixel size, image width, image height.",
    );
    expect(screen.getByLabelText("Effective focal length")).toHaveValue(420);
  });
});
