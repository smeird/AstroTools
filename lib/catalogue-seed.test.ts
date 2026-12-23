import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import {
  CATALOGUE_VERIFICATION_DATE,
  catalogueSeed,
  SENSOR_DIMENSION_TOLERANCE_MM,
  validateCatalogueSeed,
} from "../prisma/data/catalogue";
import { resolveSeedDatabaseUrl, validateSeedTargetSvgs } from "../prisma/seed";
import { validateStaticTargetSvg } from "./security/static-svg";

function mutableCatalogue() {
  return structuredClone(catalogueSeed);
}

describe("catalogue seed data", () => {
  it("prefers controlled migration credentials for production seeding", () => {
    expect(
      resolveSeedDatabaseUrl({
        DATABASE_URL: "postgresql://runtime.example/astrotools",
        MIGRATION_DATABASE_URL: "postgresql://migration.example/astrotools",
      }),
    ).toBe("postgresql://migration.example/astrotools");
    expect(() => resolveSeedDatabaseUrl({})).toThrow(
      /MIGRATION_DATABASE_URL or DATABASE_URL is required/,
    );
  });

  it("contains the reviewed equipment and target catalogue", () => {
    expect(catalogueSeed.telescopes).toHaveLength(211);
    expect(catalogueSeed.opticalModifiers).toHaveLength(153);
    expect(catalogueSeed.astronomicalTargets).toHaveLength(6);
  });

  it("keeps all original modifier links and nominal factors", () => {
    const active = catalogueSeed.opticalModifiers.filter((row) => row.active);
    expect(new Set(active.map((row) => row.manufacturerSlug)).size).toBe(13);
    expect(
      Object.fromEntries(
        active.map(({ slug, multiplier }) => [slug, multiplier]),
      ),
    ).toMatchObject({
      "reducer-lens-0-7x-edgehd-800": 0.7,
      "reducer-lens-0-7x-edgehd-1100": 0.7,
      "fastar-hyperstar-f-2-edgehd-1100": 0.2,
      "reducer-corrector-0-85x-evostar-80": 0.85,
      "reducer-corrector-0-63x-sct": 0.63,
      "omni-2x-barlow-1-25": 2,
      "x-cel-lx-3x-barlow-1-25": 3,
      "reducer-corrector-0-85x-evostar-100": 0.85,
      "quattro-coma-corrector": 1,
      "evostar-100edx-flattener-0-92x": 0.92,
    });
  });

  it("distinguishes optical factors by telescope and spacing", () => {
    for (const [slug, multiplier, note] of [
      ["svbony-sv209-80", 1, "80 mm"],
      ["svbony-sv209-122", 0.8, "122 mm"],
      ["astro-physics-ccdt67-50", 0.75, "50 mm"],
      ["astro-physics-ccdt67-85", 0.67, "85 mm"],
      ["vixen-sd-flattener-hd-81", 1.03, "SD81S"],
    ] as const) {
      expect(
        catalogueSeed.opticalModifiers.find((row) => row.slug === slug),
      ).toMatchObject({
        multiplier,
        compatibleNotes: expect.stringContaining(note),
      });
    }
    for (const row of catalogueSeed.opticalModifiers) {
      if (row.modifierType.startsWith("reducer"))
        expect(row.multiplier, row.slug).toBeLessThan(1);
      if (["barlow", "focal-extender"].includes(row.modifierType))
        expect(row.multiplier, row.slug).toBeGreaterThan(1);
      expect(row.verifiedAt, row.slug).toBe("2026-12-23");
    }
  });

  it("rejects unknown modifier categories, missing notes and factors outside the calculator range", () => {
    for (const invalid of [
      { modifierType: "lens" },
      { compatibleNotes: " " },
      { multiplier: 0.09 },
      { multiplier: 10.1 },
    ]) {
      const input = mutableCatalogue();
      Object.assign(input.opticalModifiers[0]!, invalid);
      expect(() => validateCatalogueSeed(input)).toThrow();
    }
  });

  it("offers active camera presets across the reviewed manufacturers", () => {
    const active = catalogueSeed.cameras.filter((camera) => camera.active);
    expect(active).toHaveLength(208);
    expect(
      new Set(active.map(({ manufacturerSlug }) => manufacturerSlug)),
    ).toEqual(
      new Set(["atik", "player-one", "qhyccd", "svbony", "touptek", "zwo"]),
    );
    expect(new Set(active.map(({ colourMode }) => colourMode))).toEqual(
      new Set(["colour", "monochrome"]),
    );
    expect(new Set(active.map(({ sensorType }) => sensorType))).toEqual(
      new Set(["CCD", "CMOS"]),
    );
  });

  it.each([
    {
      slug: "asi2600mc-pro",
      sensorName: "Sony IMX571",
      sensorWidthMm: 23.5,
      sensorHeightMm: 15.7,
      pixelSizeUm: 3.76,
      resolutionWidthPx: 6248,
      resolutionHeightPx: 4176,
      colourMode: "colour",
    },
    {
      slug: "asi533mc-pro",
      sensorName: "Sony IMX533",
      sensorWidthMm: 11.31,
      sensorHeightMm: 11.31,
      pixelSizeUm: 3.76,
      resolutionWidthPx: 3008,
      resolutionHeightPx: 3008,
      colourMode: "colour",
    },
    {
      slug: "asi1600mm-pro",
      sensorName: "Panasonic MN34230ALJ",
      sensorWidthMm: 17.6,
      sensorHeightMm: 13.3,
      pixelSizeUm: 3.8,
      resolutionWidthPx: 4656,
      resolutionHeightPx: 3520,
      colourMode: "monochrome",
    },
  ])(
    "preserves the original ZWO preset for shared links to $slug",
    (preset) => {
      expect(
        catalogueSeed.cameras.find(({ slug }) => slug === preset.slug),
      ).toMatchObject({ ...preset, manufacturerSlug: "zwo", active: true });
    },
  );

  it("uses the QHY268 effective image area without optical black or overscan pixels", () => {
    for (const slug of ["qhy268m-ph", "qhy268c-ph"]) {
      expect(
        catalogueSeed.cameras.find((camera) => camera.slug === slug),
      ).toMatchObject({
        sensorName: "Sony IMX571",
        resolutionWidthPx: 6252,
        resolutionHeightPx: 4176,
        pixelSizeUm: 3.76,
        sensorWidthMm: 23.5075,
        sensorHeightMm: 15.7018,
      });
    }
  });

  it("covers multiple telescope vendors and explicit optical families", () => {
    const counts: Record<string, number> = {};
    for (const { manufacturerSlug } of catalogueSeed.telescopes) {
      counts[manufacturerSlug] = (counts[manufacturerSlug] ?? 0) + 1;
    }
    expect(counts).toEqual({
      askar: 28,
      celestron: 35,
      "explore-scientific": 15,
      "planewave-instruments": 8,
      "sky-watcher": 37,
      takahashi: 18,
      "tele-vue": 5,
      vixen: 15,
      "william-optics": 47,
      zwo: 3,
    });

    const designs = catalogueSeed.telescopes.map(({ opticalDesign }) =>
      opticalDesign.toLowerCase(),
    );
    expect(designs.some((design) => design.includes("refractor"))).toBe(true);
    expect(designs.some((design) => design.includes("newtonian"))).toBe(true);
    expect(
      designs.some((design) => design.includes("schmidt-cassegrain")),
    ).toBe(true);
    expect(designs.some((design) => design.includes("dall-kirkham"))).toBe(
      true,
    );

    expect(
      catalogueSeed.telescopes
        .filter(({ active }) => !active)
        .map(({ slug }) => slug),
    ).toEqual(["esprit-150ed"]);
  });

  it("links each equipment preset to manufacturer specifications", () => {
    const domains = new Map(
      catalogueSeed.manufacturers.map(({ slug, websiteUrl }) => [
        slug,
        new URL(websiteUrl).hostname.replace(/^www\./, ""),
      ]),
    );
    // PlaneWave now publishes its CDK specifications on Observable Space.
    domains.set("planewave-instruments", "store.observable.space");
    for (const { slug, manufacturerSlug, sourceUrl } of [
      ...catalogueSeed.telescopes,
      ...catalogueSeed.cameras,
      ...catalogueSeed.opticalModifiers,
    ]) {
      const source = new URL(sourceUrl);
      const allowed = [domains.get(manufacturerSlug)];
      if (manufacturerSlug === "sky-watcher") allowed.push("skywatcher.com");
      if (manufacturerSlug === "vixen") allowed.push("vixen-m.co.jp");
      if (manufacturerSlug === "explore-scientific")
        allowed.push("bresser.com");
      expect(
        allowed.some(
          (domain) =>
            source.hostname === domain ||
            source.hostname.endsWith(`.${domain}`),
        ),
        slug,
      ).toBe(true);
      expect(source.pathname, slug).not.toMatch(
        /^\/(?:collections(?:\/.*)?)?$/,
      );
    }
  });

  it.each([
    ["flt-120", 120, 780],
    ["flt-132", 132, 910],
    ["quattro-150p", 150, 600],
    ["quattro-200p", 205, 800],
    ["skymax-127", 127, 1540],
    ["edgehd-9-25", 234.95, 2350],
    ["cdk17", 432, 2939],
    ["cdk20", 508, 3951],
    ["cdk20-f-6-8", 508, 3454],
    ["cdk24", 610, 3974],
    ["askar-103apo", 103, 700.4],
    ["takahashi-fsq-106edx4", 106, 530],
    ["zwo-ff90-apo", 90, 609],
  ] as const)(
    "preserves manufacturer aperture and native focal length for %s",
    (slug, apertureMm, nativeFocalLengthMm) => {
      expect(
        catalogueSeed.telescopes.find((scope) => scope.slug === slug),
      ).toMatchObject({
        apertureMm,
        nativeFocalLengthMm,
        active: true,
      });
    },
  );

  it("rejects missing optical design and non-positive native measurements", () => {
    for (const invalid of [
      { opticalDesign: " " },
      { apertureMm: 0 },
      { nativeFocalLengthMm: -1 },
    ]) {
      const input = mutableCatalogue();
      Object.assign(input.telescopes[0]!, invalid);
      expect(() => validateCatalogueSeed(input)).toThrow();
    }
  });

  it("includes the user's EdgeHD 11 imaging configuration", () => {
    expect(
      catalogueSeed.telescopes.find(
        ({ slug }) => slug === "edgehd-11-optical-tube-assembly",
      ),
    ).toMatchObject({
      apertureMm: 279.4,
      nativeFocalLengthMm: 2800,
      sourceUrl:
        "https://www.celestron.com/products/edgehd-11-optical-tube-assembly-cge-dovetail",
    });
    expect(
      catalogueSeed.opticalModifiers.find(
        ({ slug }) => slug === "reducer-lens-0-7x-edgehd-1100",
      ),
    ).toMatchObject({ multiplier: 0.7 });
    expect(
      catalogueSeed.opticalModifiers.find(
        ({ slug }) => slug === "fastar-hyperstar-f-2-edgehd-1100",
      ),
    ).toMatchObject({ multiplier: 0.2 });
  });

  it("has valid provenance and the agreed verification date", () => {
    for (const manufacturer of catalogueSeed.manufacturers) {
      expect(new URL(manufacturer.websiteUrl).protocol).toBe("https:");
    }

    const sourcedRecords = [
      ...catalogueSeed.telescopes,
      ...catalogueSeed.cameras,
      ...catalogueSeed.opticalModifiers,
      ...catalogueSeed.astronomicalTargets,
    ];

    for (const record of sourcedRecords) {
      expect(new URL(record.sourceUrl).protocol).toBe("https:");
      expect([
        CATALOGUE_VERIFICATION_DATE,
        "2026-08-01",
        "2026-08-02",
        "2026-12-23",
      ]).toContain(record.verifiedAt);
    }
  });

  it("stores target orientation as a canonical north-through-east position angle", () => {
    for (const target of catalogueSeed.astronomicalTargets) {
      expect(target.defaultRotationDeg).toBeGreaterThanOrEqual(0);
      expect(target.defaultRotationDeg).toBeLessThan(180);
    }

    expect(
      catalogueSeed.astronomicalTargets.find(
        ({ slug }) => slug === "m31-andromeda-galaxy",
      ),
    ).toMatchObject({
      angularWidthDeg: 3.3255,
      angularHeightDeg: 1.179833,
      defaultRotationDeg: 35,
      sourceUrl:
        "https://simbad.cds.unistra.fr/simbad/sim-basic?Ident=Messier+31",
    });
    expect(
      catalogueSeed.astronomicalTargets.find(
        ({ slug }) => slug === "ngc-2237-rosette-nebula",
      ),
    ).toMatchObject({
      angularWidthDeg: 2.1,
      angularHeightDeg: 1.916667,
      defaultRotationDeg: 90,
      framingNote:
        "Planning proxy based on the cited 126 × 115 arcminute north-up, east-left image frame; not a calibrated boundary of the nebula.",
      sourceUrl: "https://www.ing.iac.es/PR/press/rosette.html",
    });

    expect(
      catalogueSeed.astronomicalTargets
        .filter(({ slug }) => slug !== "ngc-2237-rosette-nebula")
        .every(({ framingNote }) => framingNote === null),
    ).toBe(true);
  });

  it("keeps the manufacturer list in sync with equipment references", () => {
    const manufacturerSlugs = new Set(
      catalogueSeed.manufacturers.map(({ slug }) => slug),
    );
    const equipment = [
      ...catalogueSeed.telescopes,
      ...catalogueSeed.cameras,
      ...catalogueSeed.opticalModifiers,
    ];
    expect(manufacturerSlugs).toEqual(
      new Set(equipment.map(({ manufacturerSlug }) => manufacturerSlug)),
    );
  });

  it("keeps catalogued camera dimensions within the derived tolerance", () => {
    for (const camera of catalogueSeed.cameras) {
      const derivedWidthMm =
        (camera.resolutionWidthPx * camera.pixelSizeUm) / 1000;
      const derivedHeightMm =
        (camera.resolutionHeightPx * camera.pixelSizeUm) / 1000;

      expect(
        Math.abs(camera.sensorWidthMm - derivedWidthMm),
      ).toBeLessThanOrEqual(SENSOR_DIMENSION_TOLERANCE_MM);
      expect(
        Math.abs(camera.sensorHeightMm - derivedHeightMm),
      ).toBeLessThanOrEqual(SENSOR_DIMENSION_TOLERANCE_MM);
    }
  });

  it("rejects duplicate slugs and natural catalogue references", () => {
    const duplicateSlug = mutableCatalogue();
    duplicateSlug.cameras[1]!.slug = duplicateSlug.cameras[0]!.slug;
    expect(() => validateCatalogueSeed(duplicateSlug)).toThrow(
      /Camera slug duplicates record 1/,
    );

    const duplicateReference = mutableCatalogue();
    duplicateReference.astronomicalTargets[1]!.catalogueName =
      duplicateReference.astronomicalTargets[0]!.catalogueName;
    expect(() => validateCatalogueSeed(duplicateReference)).toThrow(
      /Target catalogue reference duplicates record 1/,
    );
  });

  it("rejects unknown manufacturer references", () => {
    const input = mutableCatalogue();
    input.telescopes[0]!.manufacturerSlug = "unknown-manufacturer";

    expect(() => validateCatalogueSeed(input)).toThrow(
      /Unknown manufacturer reference/,
    );
  });

  it("rejects missing or malformed provenance", () => {
    const insecureSource = mutableCatalogue();
    insecureSource.telescopes[0]!.sourceUrl = "http://example.test/telescope";
    expect(() => validateCatalogueSeed(insecureSource)).toThrow(
      /must use HTTPS/,
    );

    const impossibleDate = mutableCatalogue();
    impossibleDate.cameras[0]!.verifiedAt = "2026-02-30";
    expect(() => validateCatalogueSeed(impossibleDate)).toThrow(
      /real calendar date/,
    );

    const oversizedSource = mutableCatalogue();
    oversizedSource.telescopes[0]!.sourceUrl = `https://example.test/${"x".repeat(2048)}`;
    expect(() => validateCatalogueSeed(oversizedSource)).toThrow();
  });

  it("rejects target position angles outside the canonical interval", () => {
    for (const invalidPositionAngle of [-0.01, 180]) {
      const input = mutableCatalogue();
      input.astronomicalTargets[0]!.defaultRotationDeg = invalidPositionAngle;

      expect(() => validateCatalogueSeed(input)).toThrow();
    }
  });

  it("rejects blank or oversized target framing qualifications", () => {
    for (const invalidFramingNote of ["   ", "x".repeat(1025)]) {
      const input = mutableCatalogue();
      input.astronomicalTargets[0]!.framingNote = invalidFramingNote;

      expect(() => validateCatalogueSeed(input)).toThrow();
    }
  });

  it("rejects camera dimension discrepancies over 0.1 mm", () => {
    const input = mutableCatalogue();
    input.cameras[0]!.sensorWidthMm += 1;

    expect(() => validateCatalogueSeed(input)).toThrow(
      /pixel-derived width by more than 0.1 mm/,
    );
  });

  it("requires complete credit and licence metadata for target assets", () => {
    const input = mutableCatalogue();
    input.astronomicalTargets[0]!.assetCredit = null;

    expect(() => validateCatalogueSeed(input)).toThrow(
      /path, credit, and licence URL together/,
    );
  });

  it("allows only safe local target asset paths", () => {
    for (const unsafePath of [
      "https://example.test/moon.svg",
      "/targets/../secrets.svg",
      "/uploads/moon.svg",
      "/targets/moon.html",
    ]) {
      const input = mutableCatalogue();
      input.astronomicalTargets[0]!.assetPath = unsafePath;

      expect(() => validateCatalogueSeed(input)).toThrow(
        /safe local path under \/targets\//,
      );
    }
  });

  it("ships deterministic local illustrations with complete attribution", () => {
    for (const target of catalogueSeed.astronomicalTargets) {
      expect(target.assetPath).toMatch(/^\/targets\/.+\.svg$/);
      expect(target.assetCredit).toBe(
        "Astrotools target illustration, CC BY 4.0",
      );
      expect(target.assetLicenseUrl).toBe(
        "https://creativecommons.org/licenses/by/4.0/",
      );

      if (!target.assetPath) {
        throw new Error(`Target ${target.slug} has no local illustration.`);
      }

      const source = readFileSync(
        new URL("../public" + target.assetPath, import.meta.url),
        "utf8",
      );
      expect(() => validateStaticTargetSvg(source)).not.toThrow();
    }

    expect(() =>
      validateSeedTargetSvgs(resolve(process.cwd(), "public")),
    ).not.toThrow();
  });
});
