import { z } from "zod";
import type { ImagingSystemResult } from "@/lib/calculations";
import type { TargetFramingGeometry } from "@/features/field-of-view/model/target-framing";

const positive = z.number().positive().max(1e12);
const transferSchema = z.object({
  effectiveFocalLengthMm: positive,
  sensorWidthMm: positive,
  sensorHeightMm: positive,
  targetWidthDeg: positive.max(360),
  targetHeightDeg: positive.max(360),
  rotationDeg: z.number().min(-180).max(180),
});

// Preserve full precision and use the axes as displayed, including portrait.
// A fragment keeps local equipment details out of the HTTP request.
export function mosaicFromFraming(
  geometry: TargetFramingGeometry,
  result: ImagingSystemResult,
) {
  const { widthMm, heightMm } = result.sensorDimensionsMm;
  const { sensorFrame, centeredTargetFit: fit } = geometry;
  const swap =
    widthMm >= heightMm !== (geometry.sensorOrientation === "landscape");
  const payload = {
    effectiveFocalLengthMm: result.effectiveFocalLengthMm,
    sensorWidthMm: swap ? heightMm : widthMm,
    sensorHeightMm: swap ? widthMm : heightMm,
    targetWidthDeg:
      fit.horizontalMarginDeg === 0
        ? sensorFrame.widthDeg
        : fit.requiredWidthDeg,
    targetHeightDeg:
      fit.verticalMarginDeg === 0
        ? sensorFrame.heightDeg
        : fit.requiredHeightDeg,
    rotationDeg: sensorFrame.rotationDeg,
  };
  return (
    "/calculators/mosaic-planning#framing=" +
    encodeURIComponent(JSON.stringify(payload))
  );
}

export function parseFramingTransfer(hash: string) {
  if (!hash.startsWith("#framing=") || hash.length > 1200) return null;
  try {
    const parsed = transferSchema.safeParse(
      JSON.parse(decodeURIComponent(hash.slice("#framing=".length))),
    );
    if (!parsed.success) return null;
    const { rotationDeg, ...values } = parsed.data;
    return {
      rotationDeg,
      values: {
        effectiveFocalLengthMm: String(values.effectiveFocalLengthMm),
        sensorWidthMm: String(values.sensorWidthMm),
        sensorHeightMm: String(values.sensorHeightMm),
        targetWidthDeg: String(values.targetWidthDeg),
        targetHeightDeg: String(values.targetHeightDeg),
      },
    };
  } catch {
    return null;
  }
}
