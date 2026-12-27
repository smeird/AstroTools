// Original numerical phantom. The centre star has exactly four pixels FWHM
// along both axes since the Gaussian drops to half height at radius two.
export function fitsFrame({
  width = 49,
  height = 49,
  bitpix = 16,
  extra = [],
  wcs = true,
  pixel = (x, y) => 100 + 1000 * 2 ** (-((x - 24) ** 2 + (y - 24) ** 2) / 4),
}: {
  width?: number;
  height?: number;
  bitpix?: number;
  extra?: string[];
  wcs?: boolean;
  pixel?: (x: number, y: number) => number;
} = {}) {
  const cards = [
    "SIMPLE  =                     T",
    "BITPIX  = " + bitpix,
    "NAXIS   = 2",
    "NAXIS1  = " + width,
    "NAXIS2  = " + height,
    ...(wcs
      ? [
          "CTYPE1  = 'RA---TAN'",
          "CTYPE2  = 'DEC--TAN'",
          "CD1_1   = -0.0003",
          "CD2_2   = 3D-4",
        ]
      : []),
    ...extra,
    "END",
  ]
    .map((v) => v.padEnd(80))
    .join("");
  const offset = Math.ceil(cards.length / 2880) * 2880;
  const bytes = Math.abs(bitpix) / 8;
  const data = new ArrayBuffer(
    offset + Math.ceil((width * height * bytes) / 2880) * 2880,
  );
  const view = new DataView(data);
  for (let i = 0; i < offset; i++) view.setUint8(i, cards.charCodeAt(i) || 32);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const pos = offset + (y * width + x) * bytes,
        value = pixel(x, y);
      if (bitpix === 8) view.setUint8(pos, value);
      else if (bitpix === 16) view.setInt16(pos, value);
      else if (bitpix === 32) view.setInt32(pos, value);
      else if (bitpix === -32) view.setFloat32(pos, value);
      else if (bitpix === -64) view.setFloat64(pos, value);
    }
  return data;
}
