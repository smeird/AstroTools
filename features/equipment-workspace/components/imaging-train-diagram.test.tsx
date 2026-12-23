import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  createEquipmentConfiguration,
  equipmentConfigurationReducer,
  manualModifier,
  modifierFromPreset,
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
      "rasa",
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

  it("uses the selected HyperStar accessory, not a multiplier, to move the EdgeHD camera", () => {
    const edge = equipmentConfigurationReducer(
      createEquipmentConfiguration(fieldOfViewCatalogueFixture),
      {
        type: "telescope-preset",
        preset: {
          ...fieldOfViewCatalogueFixture.telescopes[0]!,
          slug: "edgehd-11-optical-tube-assembly",
          model: "EdgeHD 11-inch Optical Tube Assembly",
          opticalDesign: "EdgeHD aplanatic Schmidt-Cassegrain",
          apertureMm: "279.4",
          nativeFocalLengthMm: "2800",
        },
      },
    );
    const hyperstar = equipmentConfigurationReducer(edge, {
      type: "modifier-add",
      modifier: modifierFromPreset(
        {
          ...fieldOfViewCatalogueFixture.opticalModifiers[0]!,
          slug: "fastar-hyperstar-f-2-edgehd-1100",
          model: "Fastar/HyperStar f/2 configuration – EdgeHD 1100",
          multiplier: "0.2",
          compatibleNotes: null,
        },
        "front-lens",
      ),
    });
    const { container, rerender } = render(
      <ImagingTrainDiagram state={hyperstar} />,
    );
    expect(
      container.querySelector('[data-light-path="hyperstar"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelectorAll('[data-camera-position="front"]'),
    ).toHaveLength(1);
    expect(container.querySelector("svg")).not.toHaveTextContent(/secondary/i);
    expect(screen.getByText("560 mm")).toBeInTheDocument();

    const manual = equipmentConfigurationReducer(hyperstar, {
      type: "telescope-mode",
      mode: "manual",
    });
    rerender(<ImagingTrainDiagram state={manual} />);
    expect(
      container.querySelector('[data-light-path="generic"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-camera-position="front"]'),
    ).toBeNull();

    const reducer = equipmentConfigurationReducer(edge, {
      type: "modifier-add",
      modifier: {
        ...manualModifier("ordinary"),
        modifierType: "reducer",
        multiplier: "0.2",
      },
    });
    rerender(<ImagingTrainDiagram state={reducer} />);
    expect(
      container.querySelector('[data-light-path="catadioptric"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-camera-position="front"]'),
    ).toBeNull();
  });

  it("shows a RASA front camera without an optical modifier", () => {
    const state = equipmentConfigurationReducer(
      createEquipmentConfiguration(fieldOfViewCatalogueFixture),
      {
        type: "telescope-preset",
        preset: {
          ...fieldOfViewCatalogueFixture.telescopes[0]!,
          slug: "rasa-11",
          model: "Rowe-Ackermann Schmidt Astrograph 11",
          opticalDesign: "Rowe-Ackermann Schmidt astrograph",
          apertureMm: "279",
          nativeFocalLengthMm: "620",
        },
      },
    );
    const { container } = render(<ImagingTrainDiagram state={state} />);
    expect(
      container.querySelector('[data-light-path="rasa"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelectorAll('[data-camera-position="front"]'),
    ).toHaveLength(1);
    expect(container.querySelector("svg")).not.toHaveTextContent(/secondary/i);
  });
});
