import { expect, it } from "vitest";
import { fitsFrame } from "@/tests/fixtures/field-tools-fits";
import { analyseFits, parseFits } from "./field-tools-fits";

it("reads reference-plane scale and a known Gaussian FWHM with comment and quote escaping", () => {
  const result = analyseFits(
    fitsFrame({
      extra: [
        "OBJECT  = 'A/B''s test' / comment",
        "EXPTIME = 2.5E+2 / seconds",
        "BUNIT   = 'ADU'",
      ],
    }),
  );
  expect(result.object).toBe("A/B's test");
  expect(result.unit).toBe("ADU");
  expect(result.exposure).toBe(250);
  expect(result.scale?.x).toBeCloseTo(1.08, 9);
  expect(result.scale?.y).toBeCloseTo(1.08, 9);
  expect(result.stars.count).toBe(1);
  expect(result.stars.fwhm).toBeCloseTo(4, 5);
  expect(result.preview.pixels[24 * 49 + 24]).toBe(255);
});

it.each([8, 16, 32, -32, -64])(
  "decodes big-endian BITPIX %i and calibrates scaled values",
  (bitpix) => {
    const result = analyseFits(
      fitsFrame({
        width: 3,
        height: 1,
        bitpix,
        pixel: (x) => x,
        extra: ["BSCALE  = 2", "BZERO   = 32768"],
      }),
    );
    expect(result.background).toBe(32770);
    expect(result.noise).toBeCloseTo(2 * 1.482602218505602, 9);
  },
);

it("supports PC rotation and row-specific angular units without inventing scales", () => {
  const extra = [
    "CTYPE1  = 'RA---TAN'",
    "CTYPE2  = 'DEC--TAN'",
    "CUNIT1  = 'arcsec'",
    "CUNIT2  = 'arcmin'",
    "CDELT1  = 2",
    "CDELT2  = 0.05",
    "PC1_1   = 0",
    "PC1_2   = -1",
    "PC2_1   = 1",
    "PC2_2   = 0",
  ];
  expect(parseFits(fitsFrame({ extra, wcs: false })).scale).toEqual({
    x: 3,
    y: 2,
  });
  expect(parseFits(fitsFrame({ wcs: false })).scale).toBeNull();
  expect(parseFits(fitsFrame({ extra: ["CUNIT1  = 'Hz'"] })).scale).toBeNull();
  expect(parseFits(fitsFrame({ extra: ["PC1_1   = 2"] })).scale).toBeNull();
});

it("drops integer blanks, scaled overflows and floating NaNs from statistics", () => {
  expect(
    analyseFits(
      fitsFrame({
        width: 3,
        height: 1,
        pixel: (x) => x - 1,
        extra: ["BLANK   = -1"],
      }),
    ).samples,
  ).toBe(2);
  expect(
    analyseFits(
      fitsFrame({
        width: 3,
        height: 1,
        bitpix: -64,
        pixel: (x) => [1, NaN, 1e308][x]!,
        extra: ["BSCALE  = 2"],
      }),
    ).samples,
  ).toBe(1);
  expect(() =>
    analyseFits(fitsFrame({ bitpix: -32, pixel: () => NaN })),
  ).toThrow(/no usable pixels/);
});

it("rejects single-pixel impulses and flat saturated cores", () => {
  for (const pixel of [
    (x: number, y: number) => (x === 24 && y === 24 ? 800 : 0),
    (x: number, y: number) =>
      Math.abs(x - 24) + Math.abs(y - 24) < 2 ? 900 : 0,
  ]) {
    expect(analyseFits(fitsFrame({ pixel })).stars).toEqual({
      count: 0,
      fwhm: null,
    });
  }
});

it("handles extra header blocks, bounds work and detects malformed inputs", () => {
  const full = fitsFrame({
    width: 1024,
    height: 1024,
    extra: Array<string>(45).fill("COMMENT synthetic"),
  });
  const result = analyseFits(full);
  expect(result.samples).toBe(65536);
  expect(result.preview.width).toBeLessThanOrEqual(512);
  expect(result.preview.height).toBeLessThanOrEqual(384);
  expect(() => parseFits(full.slice(0, 80))).toThrow(/Incomplete/);
  expect(() => parseFits(full.slice(0, 5760))).toThrow(/shorter/);
  expect(() => parseFits(fitsFrame({ bitpix: 64 }))).toThrow(/BITPIX/);
  expect(() =>
    parseFits(fitsFrame({ extra: ["NAXIS1  = 100000000"] })),
  ).toThrow(/Duplicate/);
  const invalid = fitsFrame();
  new DataView(invalid).setUint8(0, 0);
  expect(() => parseFits(invalid)).toThrow(/Invalid FITS header/);
});

it("samples multiple pixel phases on regular stripes and exposes only selected header values", () => {
  const frame = fitsFrame({
    width: 1024,
    height: 1024,
    pixel: (x) => x % 16,
    extra: ["INSTRUME= 'Synthetic'", "OBSERVER= 'PRIVATE_VALUE'"],
  });
  const result = analyseFits(frame);
  expect(result.background).toBeGreaterThan(6);
  expect(result.noise).toBeGreaterThan(4);
  expect(result.metadata).toContainEqual({
    key: "INSTRUME",
    value: "Synthetic",
  });
  expect(result.metadata.some((m) => m.value === "PRIVATE_VALUE")).toBe(false);
});
