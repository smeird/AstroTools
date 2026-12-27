import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { fieldOfViewCatalogueFixture as catalogue } from "@/tests/fixtures/field-of-view-catalogue";
import { FieldOfViewLab } from "./field-of-view-lab";
import { createEquipmentConfiguration } from "../model/equipment-configuration";
import {
  FIELD_OF_VIEW_PERSISTENCE_KEY,
  serializePersistedFieldOfViewState,
} from "../model/persistence";
import {
  imagingTrainFromConfiguration,
  SHARED_IMAGING_TRAIN_KEY,
} from "@/features/shared-equipment/telescope-selection";

afterEach(() => {
  window.history.replaceState(null, "", "/");
  localStorage.clear();
});

describe("framing links", () => {
  it("applies catalogue targets to existing equipment without dropping the rig or site", () => {
    const base = createEquipmentConfiguration(catalogue);
    const state = { ...base, binning: "2" as const };
    const train = imagingTrainFromConfiguration(state, "Wide field", {
      bortleClass: "5",
      skyQualityMagArcsec2: "19.23",
    });
    localStorage.setItem(
      FIELD_OF_VIEW_PERSISTENCE_KEY,
      serializePersistedFieldOfViewState(state)!,
    );
    localStorage.setItem(SHARED_IMAGING_TRAIN_KEY, JSON.stringify(train));
    window.history.replaceState(
      null,
      "",
      "/calculators/field-of-view#target=ngc7000",
    );
    render(<FieldOfViewLab catalogue={catalogue} restorePersistedState />);
    expect(
      screen.getByRole("combobox", { name: "Astronomical target" }),
    ).toHaveValue("North America Nebula · NGC 7000");
    expect(screen.getByRole("radio", { name: "2×" })).toBeChecked();
    fireEvent.change(screen.getByRole("slider", { name: "Frame rotation" }), {
      target: { value: "70" },
    });
    expect(localStorage.getItem(SHARED_IMAGING_TRAIN_KEY)).toBe(
      JSON.stringify(train),
    );
  });
  it("uses the full share URL when an offline cache supplies the bare page", () => {
    window.history.replaceState(
      null,
      "",
      "/calculators/field-of-view?v=1&f=888&rot=12&target=m51#target=ngc7000",
    );
    render(<FieldOfViewLab catalogue={catalogue} restorePersistedState />);
    expect(
      screen.getByRole("spinbutton", { name: "Native focal length" }),
    ).toHaveValue(888);
    expect(screen.getByRole("slider", { name: "Frame rotation" })).toHaveValue(
      "12",
    );
    expect(
      screen.getByRole("combobox", { name: "Astronomical target" }),
    ).toHaveValue("Whirlpool Galaxy · M51");
  });
  it("uses the normal safe notice when an offline share URL is invalid", () => {
    window.history.replaceState(
      null,
      "",
      "/calculators/field-of-view?v=1&target=unlisted-target",
    );
    render(<FieldOfViewLab catalogue={catalogue} restorePersistedState />);
    expect(
      screen.getByRole("note", { name: "Shared-link adjustment" }),
    ).toHaveTextContent("astronomical target");
    expect(screen.queryByText(/unlisted-target/)).toBeNull();
  });
});
