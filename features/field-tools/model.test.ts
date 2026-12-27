import { afterEach, expect, it, vi } from "vitest";
import {
  SHARED_IMAGING_TRAIN_KEY,
  type SharedImagingTrain,
} from "@/features/shared-equipment/telescope-selection";
import {
  BACKFOCUS_SPACING_PERSISTENCE_KEY,
  serializeBackfocusSpacing,
} from "@/features/backfocus-spacing/model/persistence";
import { compatibilityReview } from "./compatibility";
import {
  example,
  restore,
  save,
  fieldReportSections,
  evaluate,
  stored,
} from "./model";

const train: SharedImagingTrain = {
  version: 1,
  rigName: "Galaxy",
  telescopeLabel: "Scope",
  cameraLabel: "Camera",
  nativeFocalLengthMm: "800",
  effectiveFocalLengthMm: "600",
  apertureMm: "100",
  opticalMultiplier: "0.75",
  pixelSizeUm: "3.76",
  sensorWidthMm: "24",
  sensorHeightMm: "18",
  binningFactor: "1",
};
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

it("keeps example values out of reports and scopes saved readings by physical rig", () => {
  const kind = "filter-compatibility";
  expect(
    fieldReportSections(train).every((s) => s.missing && s.rows.length === 0),
  ).toBe(true);
  const draft = example(kind, train);
  expect(draft).toMatchObject({
    widthMm: "24",
    heightMm: "18",
    focalRatio: "6",
  });
  expect(save(kind, train, { ...draft, distanceMm: "18", clearMm: "34" })).toBe(
    true,
  );
  expect(restore(kind, train)?.distanceMm).toBe("18");
  expect(restore(kind, { ...train, binningFactor: "2" })?.distanceMm).toBe(
    "18",
  );
  expect(restore(kind, { ...train, cameraLabel: "Other" })).toBeNull();
  expect(restore(kind, null)).toBeNull();
  const result = fieldReportSections(train).find((s) => s.id === kind);
  expect(result?.rows[0]).toMatchObject({ value: "33", unit: "mm" });
  expect(save(kind, train, null)).toBe(true);
  expect(restore(kind, train)).toBeNull();
});

it("does not coerce empty or untrusted values to zero", () => {
  const kind = "mount-payload";
  const draft = example(kind, null);
  for (const value of ["", " ", "1e999", "0x5", "NaN", "-1"]) {
    expect(evaluate(kind, { ...draft, cameraKg: value })).toBeNull();
    expect(save(kind, null, { ...draft, cameraKg: value })).toBe(false);
  }
  save(kind, null, draft);
  localStorage.setItem(localStorage.key(0)!, "{invalid");
  expect(restore(kind, null)).toBeNull();
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("storage disabled");
  });
  expect(stored("x")).toBeNull();
});

it("flags sampling and payload risks and distinguishes the unconfirmed back-focus stack", () => {
  localStorage.setItem(SHARED_IMAGING_TRAIN_KEY, JSON.stringify(train));
  localStorage.setItem(
    BACKFOCUS_SPACING_PERSISTENCE_KEY,
    serializeBackfocusSpacing({
      nominalBackfocusMm: "55",
      cameraDepthMm: "17.5",
      filterWheelDepthMm: "20",
      guiderDepthMm: "0",
      otherAdaptersMm: "0",
      installedSpacerMm: "10",
      filterThicknessMm: "0",
      filterRefractiveIndex: "1.5",
    }),
  );
  save("mount-payload", train, {
    ...example("mount-payload", train),
    ratingKg: "5",
  });
  const checks = compatibilityReview().checks;
  expect(checks[0]?.text).toMatch(/undersampled/);
  expect(checks[1]).toMatchObject({
    state: "Review measurements",
    text: "Short by 7.5 mm.",
  });
  expect(checks[2]?.state).toBe("Needs inputs");
  expect(checks[3]?.state).toBe("Check");
  expect(checks[4]?.state).toBe("Needs inputs");
});
