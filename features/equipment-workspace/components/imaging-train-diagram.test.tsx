import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  createEquipmentConfiguration,
  equipmentConfigurationReducer,
} from "@/features/field-of-view/model/equipment-configuration";
import { fieldOfViewCatalogueFixture } from "@/tests/fixtures/field-of-view-catalogue";

import {
  classifyOpticalDesign,
  ImagingTrainDiagram,
} from "./imaging-train-diagram";

describe("imaging train diagram", () => {
  it("classifies catalogue optical designs without focal-ratio guessing", () => {
    expect(classifyOpticalDesign("ED doublet apochromatic refractor")).toBe(
      "refractor",
    );
    expect(classifyOpticalDesign("EdgeHD Schmidt-Cassegrain")).toBe(
      "catadioptric",
    );
    expect(classifyOpticalDesign("Newtonian reflector")).toBe("reflector");
    expect(classifyOpticalDesign("Corrected Dall-Kirkham reflector")).toBe(
      "generic",
    );
    expect(classifyOpticalDesign("Rowe-Ackermann Schmidt astrograph")).toBe(
      "generic",
    );
    expect(classifyOpticalDesign(null)).toBe("generic");
  });

  it("shows every valid selected and derived rig fact", () => {
    render(
      <ImagingTrainDiagram
        state={createEquipmentConfiguration(fieldOfViewCatalogueFixture)}
      />,
    );

    expect(screen.getByRole("img")).toHaveAccessibleName(
      /ED doublet apochromatic refractor/,
    );
    expect(screen.getByRole("img")).toHaveAccessibleName(
      /Two-dimensional refractor line diagram shows the representative light path/,
    );
    expect(screen.getByText("Clear aperture")).toBeInTheDocument();
    expect(screen.getAllByText("Ø 80.0 mm")).toHaveLength(2);
    expect(screen.getByText("Effective focal length")).toBeInTheDocument();
    expect(screen.getByText("Sensor", { selector: "dt" })).toBeInTheDocument();
    expect(screen.getByText("Image scale")).toBeInTheDocument();
  });

  it("shows side focus only while the Newtonian preset is selected", () => {
    const preset = {
      ...fieldOfViewCatalogueFixture.telescopes[0]!,
      opticalDesign: "Newtonian reflector",
    };
    const state = equipmentConfigurationReducer(
      createEquipmentConfiguration(fieldOfViewCatalogueFixture),
      { type: "telescope-preset", preset },
    );
    const { rerender } = render(<ImagingTrainDiagram state={state} />);
    expect(screen.getByRole("img")).toHaveAccessibleName(/side-mounted sensor/);
    expect(screen.getByText("diagonal mirror")).toBeInTheDocument();
    rerender(
      <ImagingTrainDiagram
        state={equipmentConfigurationReducer(state, {
          type: "telescope-mode",
          mode: "manual",
        })}
      />,
    );
    expect(screen.getByRole("img")).toHaveAccessibleName(
      /optical cutaway is unavailable/,
    );
    expect(screen.queryByText("diagonal mirror")).toBeNull();
  });

  it("uses a distinct folded light path for a Schmidt-Cassegrain", () => {
    const state = equipmentConfigurationReducer(
      createEquipmentConfiguration(fieldOfViewCatalogueFixture),
      {
        type: "telescope-preset",
        preset: fieldOfViewCatalogueFixture.telescopes[0]!,
      },
    );
    const { container } = render(<ImagingTrainDiagram state={state} />);

    expect(screen.getByRole("img")).toHaveAccessibleName(
      /Two-dimensional catadioptric line diagram shows the representative light path/,
    );
    expect(
      container.querySelector('[data-light-path="catadioptric"]'),
    ).toBeInTheDocument();
    expect(screen.getByText("corrector + secondary")).toBeInTheDocument();
    expect(screen.getByText("primary mirror")).toBeInTheDocument();
  });
});
