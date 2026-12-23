import { z } from "zod";

import { MAX_CATALOGUE_SLUG_LENGTH } from "@/lib/catalogue-constants";

import zwoCameras from "./cameras/zwo.json";
import atikCameras from "./cameras/atik.json";
import playerOneCameras from "./cameras/player-one.json";
import qhyCameras from "./cameras/qhyccd.json";
import svbonyCameras from "./cameras/svbony.json";
import touptekCameras from "./cameras/touptek.json";
import askarTelescopes from "./telescopes/askar.json";
import celestronTelescopes from "./telescopes/celestron.json";
import exploreScientificTelescopes from "./telescopes/explore-scientific.json";
import planewaveInstrumentsTelescopes from "./telescopes/planewave-instruments.json";
import skyWatcherTelescopes from "./telescopes/sky-watcher.json";
import takahashiTelescopes from "./telescopes/takahashi.json";
import teleVueTelescopes from "./telescopes/tele-vue.json";
import vixenTelescopes from "./telescopes/vixen.json";
import williamOpticsTelescopes from "./telescopes/william-optics.json";
import zwoTelescopes from "./telescopes/zwo.json";

export const SENSOR_DIMENSION_TOLERANCE_MM = 0.1;
export const CATALOGUE_VERIFICATION_DATE = "2026-07-30";

const slugSchema = z
  .string()
  .min(1)
  .max(MAX_CATALOGUE_SLUG_LENGTH)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slugs must contain lowercase letters, numbers, and single hyphens only.",
  );

const textSchema = z.string().trim().min(1);
const sourceUrlSchema = z
  .string()
  .max(2048)
  .url()
  .refine((value) => new URL(value).protocol === "https:", {
    message: "Catalogue provenance URLs must use HTTPS.",
  });
const verifiedDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use an ISO 8601 calendar date.")
  .refine(
    (value) => {
      const parsed = new Date(`${value}T00:00:00.000Z`);
      return (
        !Number.isNaN(parsed.valueOf()) &&
        parsed.toISOString().slice(0, 10) === value
      );
    },
    { message: "Verification date must be a real calendar date." },
  );
const positiveMeasurementSchema = z.number().finite().positive();
const targetAssetPathSchema = z
  .string()
  .trim()
  .max(255)
  .regex(
    /^\/targets\/[a-z0-9]+(?:-[a-z0-9]+)*\.(?:avif|png|svg|webp)$/,
    "Target assets must use a safe local path under /targets/.",
  );

const manufacturerSchema = z
  .object({
    slug: slugSchema,
    name: textSchema.max(255),
    websiteUrl: sourceUrlSchema,
  })
  .strict();

const telescopeSchema = z
  .object({
    manufacturerSlug: slugSchema,
    slug: slugSchema,
    model: textSchema.max(255),
    opticalDesign: textSchema.max(255),
    apertureMm: positiveMeasurementSchema,
    nativeFocalLengthMm: positiveMeasurementSchema,
    active: z.boolean(),
    sourceUrl: sourceUrlSchema,
    verifiedAt: verifiedDateSchema,
  })
  .strict();

const cameraSchema = z
  .object({
    manufacturerSlug: slugSchema,
    slug: slugSchema,
    model: textSchema.max(255),
    sensorName: textSchema.max(255),
    sensorWidthMm: positiveMeasurementSchema,
    sensorHeightMm: positiveMeasurementSchema,
    pixelSizeUm: positiveMeasurementSchema,
    resolutionWidthPx: z.number().int().positive(),
    resolutionHeightPx: z.number().int().positive(),
    sensorType: textSchema.max(100),
    colourMode: textSchema.max(100),
    active: z.boolean(),
    sourceUrl: sourceUrlSchema,
    verifiedAt: verifiedDateSchema,
  })
  .strict();

const opticalModifierSchema = z
  .object({
    manufacturerSlug: slugSchema,
    slug: slugSchema,
    model: textSchema.max(255),
    modifierType: textSchema.max(100),
    multiplier: positiveMeasurementSchema.max(10),
    compatibleNotes: textSchema.nullable(),
    active: z.boolean(),
    sourceUrl: sourceUrlSchema,
    verifiedAt: verifiedDateSchema,
  })
  .strict();

const targetSchema = z
  .object({
    slug: slugSchema,
    catalogueName: textSchema.max(255),
    commonName: textSchema.max(255),
    category: textSchema.max(100),
    angularWidthDeg: positiveMeasurementSchema.max(360),
    angularHeightDeg: positiveMeasurementSchema.max(180),
    // Astronomical position angle: degrees from celestial north through east.
    // Rectangle axes repeat at 180°, so the canonical stored interval is
    // inclusive of 0° and exclusive of 180°.
    defaultRotationDeg: z.number().finite().min(0).lt(180),
    assetPath: targetAssetPathSchema.nullable().default(null),
    assetCredit: textSchema.max(1024).nullable().default(null),
    assetLicenseUrl: sourceUrlSchema.nullable().default(null),
    framingNote: textSchema.max(1024).nullable().default(null),
    sourceUrl: sourceUrlSchema,
    verifiedAt: verifiedDateSchema,
  })
  .strict();

function reportDuplicates<T>(
  values: readonly T[],
  keyOf: (value: T) => string,
  path: string,
  field: string,
  description: string,
  context: z.core.$RefinementCtx,
) {
  const firstIndexByKey = new Map<string, number>();

  values.forEach((value, index) => {
    const key = keyOf(value).toLocaleLowerCase("en-GB");
    const firstIndex = firstIndexByKey.get(key);

    if (firstIndex === undefined) {
      firstIndexByKey.set(key, index);
      return;
    }

    context.addIssue({
      code: "custom",
      path: [path, index, field],
      message: `${description} duplicates record ${firstIndex + 1}.`,
    });
  });
}

export const catalogueSeedSchema = z
  .object({
    manufacturers: z.array(manufacturerSchema).min(1),
    telescopes: z.array(telescopeSchema),
    cameras: z.array(cameraSchema),
    opticalModifiers: z.array(opticalModifierSchema),
    astronomicalTargets: z.array(targetSchema),
  })
  .strict()
  .superRefine((catalogue, context) => {
    reportDuplicates(
      catalogue.manufacturers,
      ({ slug }) => slug,
      "manufacturers",
      "slug",
      "Manufacturer slug",
      context,
    );
    reportDuplicates(
      catalogue.manufacturers,
      ({ websiteUrl }) => websiteUrl,
      "manufacturers",
      "websiteUrl",
      "Manufacturer website",
      context,
    );

    const manufacturerSlugs = new Set(
      catalogue.manufacturers.map(({ slug }) => slug),
    );

    const referencedCollections = [
      ["telescopes", catalogue.telescopes],
      ["cameras", catalogue.cameras],
      ["opticalModifiers", catalogue.opticalModifiers],
    ] as const;

    for (const [collectionName, records] of referencedCollections) {
      records.forEach(({ manufacturerSlug }, index) => {
        if (!manufacturerSlugs.has(manufacturerSlug)) {
          context.addIssue({
            code: "custom",
            path: [collectionName, index, "manufacturerSlug"],
            message: `Unknown manufacturer reference: ${manufacturerSlug}.`,
          });
        }
      });
    }

    reportDuplicates(
      catalogue.telescopes,
      ({ slug }) => slug,
      "telescopes",
      "slug",
      "Telescope slug",
      context,
    );
    reportDuplicates(
      catalogue.telescopes,
      ({ manufacturerSlug, model }) => `${manufacturerSlug}\u0000${model}`,
      "telescopes",
      "model",
      "Telescope manufacturer/model reference",
      context,
    );
    reportDuplicates(
      catalogue.cameras,
      ({ slug }) => slug,
      "cameras",
      "slug",
      "Camera slug",
      context,
    );
    reportDuplicates(
      catalogue.cameras,
      ({ manufacturerSlug, model }) => `${manufacturerSlug}\u0000${model}`,
      "cameras",
      "model",
      "Camera manufacturer/model reference",
      context,
    );
    reportDuplicates(
      catalogue.opticalModifiers,
      ({ slug }) => slug,
      "opticalModifiers",
      "slug",
      "Optical modifier slug",
      context,
    );
    reportDuplicates(
      catalogue.opticalModifiers,
      ({ manufacturerSlug, model }) => `${manufacturerSlug}\u0000${model}`,
      "opticalModifiers",
      "model",
      "Optical modifier manufacturer/model reference",
      context,
    );
    reportDuplicates(
      catalogue.astronomicalTargets,
      ({ slug }) => slug,
      "astronomicalTargets",
      "slug",
      "Target slug",
      context,
    );
    reportDuplicates(
      catalogue.astronomicalTargets,
      ({ catalogueName }) => catalogueName,
      "astronomicalTargets",
      "catalogueName",
      "Target catalogue reference",
      context,
    );

    catalogue.cameras.forEach((camera, index) => {
      const derivedWidthMm =
        (camera.resolutionWidthPx * camera.pixelSizeUm) / 1000;
      const derivedHeightMm =
        (camera.resolutionHeightPx * camera.pixelSizeUm) / 1000;

      if (
        Math.abs(camera.sensorWidthMm - derivedWidthMm) >
        SENSOR_DIMENSION_TOLERANCE_MM + Number.EPSILON
      ) {
        context.addIssue({
          code: "custom",
          path: ["cameras", index, "sensorWidthMm"],
          message: `Catalogue width differs from the pixel-derived width by more than ${SENSOR_DIMENSION_TOLERANCE_MM} mm.`,
        });
      }

      if (
        Math.abs(camera.sensorHeightMm - derivedHeightMm) >
        SENSOR_DIMENSION_TOLERANCE_MM + Number.EPSILON
      ) {
        context.addIssue({
          code: "custom",
          path: ["cameras", index, "sensorHeightMm"],
          message: `Catalogue height differs from the pixel-derived height by more than ${SENSOR_DIMENSION_TOLERANCE_MM} mm.`,
        });
      }
    });

    catalogue.astronomicalTargets.forEach((target, index) => {
      const assetFields = [
        target.assetPath,
        target.assetCredit,
        target.assetLicenseUrl,
      ];
      const suppliedAssetFields = assetFields.filter(
        (value) => value !== null,
      ).length;

      if (suppliedAssetFields > 0 && suppliedAssetFields < assetFields.length) {
        context.addIssue({
          code: "custom",
          path: ["astronomicalTargets", index, "assetPath"],
          message:
            "A target asset must include its path, credit, and licence URL together.",
        });
      }
    });
  });

export type CatalogueSeed = z.infer<typeof catalogueSeedSchema>;
export type CatalogueManufacturer = CatalogueSeed["manufacturers"][number];
export type CatalogueTelescope = CatalogueSeed["telescopes"][number];
export type CatalogueCamera = CatalogueSeed["cameras"][number];
export type CatalogueOpticalModifier =
  CatalogueSeed["opticalModifiers"][number];
export type CatalogueAstronomicalTarget =
  CatalogueSeed["astronomicalTargets"][number];

export function validateCatalogueSeed(input: unknown): CatalogueSeed {
  return catalogueSeedSchema.parse(input);
}

// Some specification tables give only resolution and pixel pitch. Convert
// to millimetres at the catalogue DECIMAL(9,4) boundary, never in the calculator.
function sensorSizeMm(pixels: number, pitchUm: number) {
  return Math.round(pixels * pitchUm * 10) / 10000;
}

const cameraSourceSchema = z.union([
  cameraSchema,
  cameraSchema
    .omit({ sensorWidthMm: true, sensorHeightMm: true })
    .transform((row) => ({
      ...row,
      sensorWidthMm: sensorSizeMm(row.resolutionWidthPx, row.pixelSizeUm),
      sensorHeightMm: sensorSizeMm(row.resolutionHeightPx, row.pixelSizeUm),
    })),
]);

export const catalogueSeed = validateCatalogueSeed({
  manufacturers: [
    {
      slug: "william-optics",
      name: "William Optics",
      websiteUrl: "https://williamoptics.com/",
    },
    {
      slug: "celestron",
      name: "Celestron",
      websiteUrl: "https://www.celestron.com/",
    },
    {
      slug: "sky-watcher",
      name: "Sky-Watcher",
      websiteUrl: "https://www.skywatcherusa.com/",
    },
    {
      slug: "planewave-instruments",
      name: "PlaneWave Instruments",
      websiteUrl: "https://planewave.com/",
    },
    {
      slug: "zwo",
      name: "ZWO",
      websiteUrl: "https://www.zwoastro.com/",
    },
    {
      slug: "askar",
      name: "Askar",
      websiteUrl: "https://www.sharpstar-optics.com/",
    },
    {
      slug: "explore-scientific",
      name: "Explore Scientific",
      websiteUrl: "https://explorescientific.com/",
    },
    {
      slug: "takahashi",
      name: "Takahashi",
      websiteUrl: "https://takahashi-europe.com/",
    },
    {
      slug: "tele-vue",
      name: "Tele Vue",
      websiteUrl: "https://www.televue.com/",
    },
    {
      slug: "vixen",
      name: "Vixen",
      websiteUrl: "https://global.vixen.co.jp/en/",
    },
    { slug: "atik", name: "Atik", websiteUrl: "https://www.atik-cameras.com/" },
    {
      slug: "player-one",
      name: "Player One Astronomy",
      websiteUrl: "https://player-one-astronomy.com/",
    },
    { slug: "qhyccd", name: "QHYCCD", websiteUrl: "https://www.qhyccd.com/" },
    { slug: "svbony", name: "SVBONY", websiteUrl: "https://www.svbony.com/" },
    {
      slug: "touptek",
      name: "ToupTek Astro",
      websiteUrl: "https://www.touptekastro.com/",
    },
  ],
  telescopes: [
    ...askarTelescopes,
    ...celestronTelescopes,
    ...exploreScientificTelescopes,
    ...planewaveInstrumentsTelescopes,
    ...skyWatcherTelescopes,
    ...takahashiTelescopes,
    ...teleVueTelescopes,
    ...vixenTelescopes,
    ...williamOpticsTelescopes,
    ...zwoTelescopes,
  ],
  cameras: z
    .array(cameraSourceSchema)
    .parse([
      ...zwoCameras,
      ...atikCameras,
      ...playerOneCameras,
      ...qhyCameras,
      ...svbonyCameras,
      ...touptekCameras,
    ]),
  opticalModifiers: [
    {
      manufacturerSlug: "celestron",
      slug: "reducer-lens-0-7x-edgehd-800",
      model: "Reducer Lens 0.7x – EdgeHD 800",
      modifierType: "reducer",
      multiplier: 0.7,
      compatibleNotes: "Compatible only with the EdgeHD 800.",
      active: true,
      sourceUrl:
        "https://www.celestron.com/products/reducer-lens-7x-edgehd-800/1000",
      verifiedAt: CATALOGUE_VERIFICATION_DATE,
    },
    {
      manufacturerSlug: "celestron",
      slug: "reducer-lens-0-7x-edgehd-1100",
      model: "Reducer Lens 0.7x – EdgeHD 1100",
      modifierType: "reducer",
      multiplier: 0.7,
      compatibleNotes: "Compatible with the EdgeHD 11-inch optical tube.",
      active: true,
      sourceUrl:
        "https://www.celestron.com/products/reducer-lens-7x-edgehd-1100",
      verifiedAt: CATALOGUE_VERIFICATION_DATE,
    },
    {
      manufacturerSlug: "celestron",
      slug: "fastar-hyperstar-f-2-edgehd-1100",
      model: "Fastar/HyperStar f/2 configuration – EdgeHD 1100",
      modifierType: "reducer",
      multiplier: 0.2,
      compatibleNotes:
        "Use with a Fastar-compatible EdgeHD 11 front-cell lens. The HyperStar/accessory lens is third-party; use this configuration instead of, not together with, the rear-cell 0.7x reducer.",
      active: true,
      sourceUrl: "https://www.celestron.com/pages/fastar-technology",
      verifiedAt: CATALOGUE_VERIFICATION_DATE,
    },
    {
      manufacturerSlug: "sky-watcher",
      slug: "reducer-corrector-0-85x-evostar-80",
      model: "Reducer/Corrector 0.85x for Evostar 80",
      modifierType: "reducer",
      multiplier: 0.85,
      compatibleNotes: "Compatible with the Evostar 80.",
      active: true,
      sourceUrl:
        "https://www.skywatcherusa.com/products/reducer-corrector-85x-for-evostar-80",
      verifiedAt: CATALOGUE_VERIFICATION_DATE,
    },
    {
      manufacturerSlug: "celestron",
      slug: "reducer-corrector-0-63x-sct",
      model: "Reducer - Corrector",
      modifierType: "reducer-corrector",
      multiplier: 0.63,
      compatibleNotes:
        "Compatible with Celestron C5, C6, C8, C9.25, C11 and C14 Schmidt-Cassegrain optical tubes; not compatible with EdgeHD tubes.",
      active: true,
      sourceUrl: "https://www.celestron.com/products/reducer-corrector",
      verifiedAt: "2026-08-02",
    },
    {
      manufacturerSlug: "celestron",
      slug: "omni-2x-barlow-1-25",
      model: "Omni 2x Barlow Lens - 1.25 inch",
      modifierType: "Barlow lens",
      multiplier: 2,
      compatibleNotes:
        "For 1.25-inch eyepieces and focusers/diagonals; doubles visual magnification.",
      active: true,
      sourceUrl: "https://www.celestron.com/products/omni-2x-barlow-lens-125in",
      verifiedAt: "2026-08-02",
    },
    {
      manufacturerSlug: "celestron",
      slug: "x-cel-lx-3x-barlow-1-25",
      model: "X-Cel LX 3x Barlow Lens - 1.25 inch",
      modifierType: "Barlow lens",
      multiplier: 3,
      compatibleNotes: "For 1.25-inch eyepieces; triples visual magnification.",
      active: true,
      sourceUrl:
        "https://www.celestron.com/products/x-cel-lx-3x-barlow-lens-125in",
      verifiedAt: "2026-08-02",
    },
    {
      manufacturerSlug: "sky-watcher",
      slug: "reducer-corrector-0-85x-evostar-100",
      model: "Reducer/Corrector 0.85x for Evostar 100",
      modifierType: "reducer-corrector",
      multiplier: 0.85,
      compatibleNotes: "Optimized for the Sky-Watcher Evostar 100 ED APO.",
      active: true,
      sourceUrl:
        "https://www.skywatcherusa.com/collections/refractor-factor-promo-2023/products/reducer-corrector-85x-for-evostar-100",
      verifiedAt: "2026-08-02",
    },
    {
      manufacturerSlug: "sky-watcher",
      slug: "quattro-coma-corrector",
      model: "Quattro Coma Corrector",
      modifierType: "coma corrector",
      multiplier: 1,
      compatibleNotes:
        "Corrects coma for compatible Sky-Watcher Quattro Newtonians without changing focal length.",
      active: true,
      sourceUrl:
        "https://www.skywatcherusa.com/products/sky-watcher-quattro-coma-corrector",
      verifiedAt: "2026-08-02",
    },
    {
      manufacturerSlug: "sky-watcher",
      slug: "evostar-100edx-flattener-0-92x",
      model: "Esprit 70EDX / Evostar 100EDX Flattener",
      modifierType: "field flattener-reducer",
      multiplier: 0.92,
      compatibleNotes:
        "For the Evostar 100EDX and Esprit 70EDX; source lists 0.92x reduction for the Evostar 100EDX configuration.",
      active: true,
      sourceUrl: "https://www.skywatcherusa.com/products/evostar-100edx",
      verifiedAt: "2026-08-02",
    },
  ],
  astronomicalTargets: [
    {
      slug: "moon",
      catalogueName: "Moon",
      commonName: "Moon",
      category: "natural-satellite",
      angularWidthDeg: 0.5,
      angularHeightDeg: 0.5,
      defaultRotationDeg: 0,
      assetPath: "/targets/moon.svg",
      assetCredit: "Astrotools target illustration, CC BY 4.0",
      assetLicenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      framingNote: null,
      sourceUrl:
        "https://science.nasa.gov/mission/hubble/multimedia/hubble-glossary/",
      verifiedAt: CATALOGUE_VERIFICATION_DATE,
    },
    {
      slug: "sun",
      catalogueName: "Sun",
      commonName: "Sun",
      category: "star",
      angularWidthDeg: 0.5,
      angularHeightDeg: 0.5,
      defaultRotationDeg: 0,
      assetPath: "/targets/sun.svg",
      assetCredit: "Astrotools target illustration, CC BY 4.0",
      assetLicenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      framingNote: null,
      sourceUrl:
        "https://science.nasa.gov/mission/hubble/multimedia/hubble-glossary/",
      verifiedAt: CATALOGUE_VERIFICATION_DATE,
    },
    {
      slug: "m31-andromeda-galaxy",
      catalogueName: "M31",
      commonName: "Andromeda Galaxy",
      category: "galaxy",
      angularWidthDeg: 3.3255,
      angularHeightDeg: 1.179833,
      defaultRotationDeg: 35,
      assetPath: "/targets/andromeda-galaxy.svg",
      assetCredit: "Astrotools target illustration, CC BY 4.0",
      assetLicenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      framingNote: null,
      sourceUrl:
        "https://simbad.cds.unistra.fr/simbad/sim-basic?Ident=Messier+31",
      verifiedAt: CATALOGUE_VERIFICATION_DATE,
    },
    {
      slug: "m42-orion-nebula",
      catalogueName: "M42",
      commonName: "Orion Nebula",
      category: "emission-nebula",
      angularWidthDeg: 1.1,
      angularHeightDeg: 1.1,
      defaultRotationDeg: 90,
      assetPath: "/targets/orion-nebula.svg",
      assetCredit: "Astrotools target illustration, CC BY 4.0",
      assetLicenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      framingNote: null,
      sourceUrl: "https://simbad.cds.unistra.fr/simbad/sim-id?Ident=M42",
      verifiedAt: CATALOGUE_VERIFICATION_DATE,
    },
    {
      slug: "m45-pleiades",
      catalogueName: "M45",
      commonName: "Pleiades",
      category: "open-cluster",
      angularWidthDeg: 1.281,
      angularHeightDeg: 1.281,
      defaultRotationDeg: 0,
      assetPath: "/targets/pleiades.svg",
      assetCredit: "Astrotools target illustration, CC BY 4.0",
      assetLicenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      framingNote: null,
      sourceUrl:
        "https://simbad.cds.unistra.fr/simbad/sim-basic?Ident=Pleiades",
      verifiedAt: CATALOGUE_VERIFICATION_DATE,
    },
    {
      slug: "ngc-2237-rosette-nebula",
      catalogueName: "NGC 2237",
      commonName: "Rosette Nebula",
      category: "emission-nebula",
      angularWidthDeg: 2.1,
      angularHeightDeg: 1.916667,
      defaultRotationDeg: 90,
      assetPath: "/targets/rosette-nebula.svg",
      assetCredit: "Astrotools target illustration, CC BY 4.0",
      assetLicenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      framingNote:
        "Planning proxy based on the cited 126 × 115 arcminute north-up, east-left image frame; not a calibrated boundary of the nebula.",
      sourceUrl: "https://www.ing.iac.es/PR/press/rosette.html",
      verifiedAt: CATALOGUE_VERIFICATION_DATE,
    },
  ],
});
