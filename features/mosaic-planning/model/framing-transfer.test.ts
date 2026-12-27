import { describe, expect, it } from "vitest";
import { calculateImagingSystem } from "@/lib/calculations";
import {
  calculateTargetFramingGeometry,
  bestFramingRotation,
} from "@/features/field-of-view/model/target-framing";
import { mosaicFromFraming, parseFramingTransfer } from "./framing-transfer";

const result = calculateImagingSystem({
  nativeFocalLengthMm: 600,
  apertureMm: 80,
  sensor: {
    geometry: { source: "physical-dimensions", widthMm: 23.5, heightMm: 15.7 },
    nativePixelSizeUm: 3.76,
  },
  binningFactor: 1,
  seeingFwhmArcsec: 2,
});
const frame = {
  fieldOfViewDeg: result.fieldOfViewDeg,
  targetAngularWidthDeg: 2.2,
  targetAngularHeightDeg: 1,
  targetRotationDeg: 42,
  frameRotationDeg: 0,
  sensorOrientation: "landscape",
  displayZoom: 1,
} as const;

describe("smart framing and mosaic handoff", () => {
  it("finds a fitting angle without changing the field, and ignores display magnification", () => {
    const initial = calculateTargetFramingGeometry(frame);
    expect(initial.centeredTargetFit.fits).toBe(false);
    const best = bestFramingRotation(initial);
    expect(best.rotationDeg).toBe(42);
    expect(best.fit.fits).toBe(true);
    expect(
      bestFramingRotation(
        calculateTargetFramingGeometry({ ...frame, displayZoom: 3 }),
      ),
    ).toEqual(best);
    expect(
      bestFramingRotation(
        calculateTargetFramingGeometry({ ...frame, frameRotationDeg: -138 }),
      ).rotationDeg,
    ).toBe(-138);
    expect(
      bestFramingRotation(
        calculateTargetFramingGeometry({ ...frame, targetAngularWidthDeg: 10 }),
      ).fit.fits,
    ).toBe(false);
  });
  it("can fit a narrow object diagonally when neither cardinal direction works", () => {
    const initial = calculateTargetFramingGeometry({
      ...frame,
      fieldOfViewDeg: {
        horizontalDeg: 2,
        verticalDeg: 2,
        diagonalDeg: Math.sqrt(8),
      },
      targetAngularWidthDeg: 2.6,
      targetAngularHeightDeg: 0.1,
      targetRotationDeg: 0,
    });
    expect(initial.centeredTargetFit.fits).toBe(false);
    expect(bestFramingRotation(initial)).toMatchObject({
      rotationDeg: 45,
      fit: { fits: true },
    });
  });
  it("sends projected dimensions in portrait sensor axes without precision loss", () => {
    const geometry = calculateTargetFramingGeometry({
      ...frame,
      frameRotationDeg: -7,
      sensorOrientation: "portrait",
    });
    const url = new URL(
      mosaicFromFraming(geometry, result),
      "https://example.com",
    );
    expect(url.search).toBe("");
    const parsed = parseFramingTransfer(url.hash);
    expect(parsed?.values.sensorWidthMm).toBe("15.7");
    expect(parsed?.values.sensorHeightMm).toBe("23.5");
    expect(Number(parsed?.values.targetWidthDeg)).toBe(
      geometry.centeredTargetFit.requiredWidthDeg,
    );
    expect(Number(parsed?.values.targetHeightDeg)).toBe(
      geometry.centeredTargetFit.requiredHeightDeg,
    );
    expect(parsed?.rotationDeg).toBe(-7);
  });
  it("ignores untrusted, incomplete or oversized fragments", () => {
    for (const hash of [
      "",
      "#framing=%zz",
      "#framing=1",
      "#framing={}",
      "#framing=" + "0".repeat(1200),
      "#framing=" +
        encodeURIComponent(
          JSON.stringify({
            effectiveFocalLengthMm: 1,
            sensorWidthMm: 0,
            sensorHeightMm: 0,
            targetWidthDeg: 1,
            targetHeightDeg: 1,
            rotationDeg: 0,
          }),
        ),
    ])
      expect(parseFramingTransfer(hash)).toBeNull();
  });
});
