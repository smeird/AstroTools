import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  CalculatorLineDiagram,
  type CalculatorDiagramKind,
} from "./calculator-line-diagram";

const kinds: CalculatorDiagramKind[] = [
  "field-of-view",
  "modifier-effects",
  "resolution-sampling",
  "sensor-tilt",
  "backfocus-spacing",
  "guiding-ratio",
  "polar-alignment",
  "exposure-snr",
  "mosaic-planning",
  "dew-heater",
  "storage-volume",
  "optimal-sub-exposure",
  "integration-planner",
  "filter-exposure-planner",
  "star-saturation",
  "guiding-exposure",
  "plate-solving-scale",
  "imaging-window",
  "atmospheric-extinction",
  "calibration-frames",
  "drizzle-planner",
  "field-rotation",
  "autofocus-planning",
];

describe("calculator line diagrams", () => {
  it("pans an overflowing illustration without scrolling the page", () => {
    render(<CalculatorLineDiagram kind="mosaic-planning" />);
    const viewport = screen.getByRole("group", {
      name: "Mosaic overlap grid diagram viewport",
    });
    Object.defineProperties(viewport, {
      clientWidth: { value: 300 },
      scrollWidth: { value: 576 },
    });
    expect(fireEvent.keyDown(viewport, { key: "ArrowRight" })).toBe(false);
    expect(viewport.scrollLeft).toBeGreaterThan(0);
    fireEvent.keyDown(viewport, { key: "ArrowLeft" });
    expect(viewport.scrollLeft).toBe(0);
  });

  it.each(kinds)("renders an accessible %s technical figure", (kind) => {
    const { container } = render(<CalculatorLineDiagram kind={kind} />);
    expect(
      container.querySelector(`[data-calculator-diagram="${kind}"]`),
    ).toBeInTheDocument();
    const image = screen.getByRole("img");
    expect(image).toHaveAccessibleName(/.+/);
    expect(image).toHaveAccessibleDescription(/.+/);
    expect(image.querySelectorAll("text").length).toBeGreaterThanOrEqual(2);
    expect(image.querySelector("path")).toBeInTheDocument();
  });
});
