import type { AstronomicalTargetDto } from "@/features/field-of-view/services/catalogue-types";
import {
  findTarget,
  sourceLicence,
  targets,
  type SkyTarget,
} from "./catalogue";

function toFootprint(target: SkyTarget): AstronomicalTargetDto {
  return {
    id: target.id,
    slug: target.id,
    catalogueName: target.source ? target.code : target.name,
    commonName:
      target.alias ||
      (target.source
        ? target.name.replace(target.code + " · ", "")
        : target.name),
    category: target.category,
    angularWidthDeg: String(target.widthDeg),
    angularHeightDeg: String(target.heightDeg),
    defaultRotationDeg: String(target.positionAngleDeg),
    assetPath: null,
    assetCredit: target.source
      ? "OpenNGC data adapted from Mattia Verga and contributors"
      : "Custom footprint entered in Astrotools",
    assetLicenseUrl: target.source ? sourceLicence : null,
    framingNote: target.note,
    sourceUrl: target.source ?? "",
    verifiedAt: target.source ? "2026-12-27" : "",
  };
}
const footprints = targets.map(toFootprint);

export function withLocalTargets(
  original: readonly AstronomicalTargetDto[],
  current: string | null,
) {
  const databaseIds = new Set(original.map(({ slug }) => slug));
  const list = [
    ...original,
    ...footprints.filter(({ slug }) => !databaseIds.has(slug)),
  ];
  const custom = current?.startsWith("field-") ? findTarget(current) : null;
  if (custom) list.unshift(toFootprint(custom));
  return list;
}
