import { z } from "zod";

export const MAX_FITS_BYTES = 128 * 1024 * 1024;
const BLOCK = 2880;
const CARD = 80;
const MAX_HEADER_BYTES = BLOCK * 360;
const fitsNumber = z
  .string()
  .regex(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[EDed][+-]?\d+)?$/)
  .transform((s) => Number(s.replace(/[Dd]/, "E")))
  .pipe(z.number());
const dimensions = z.number().int().min(1).max(100000);
const headerSchema = z.object({
  width: dimensions,
  height: dimensions,
  bitpix: z.union([
    z.literal(8),
    z.literal(16),
    z.literal(32),
    z.literal(-32),
    z.literal(-64),
  ]),
  bscale: z.number().refine((v) => v !== 0),
  bzero: z.number(),
  blank: z.number().int().optional(),
});

type Header = Map<string, string>;

function readHeader(buffer: ArrayBuffer) {
  if (buffer.byteLength > MAX_FITS_BYTES)
    throw new Error("Select a FITS file no larger than 128 MiB.");
  const bytes = new Uint8Array(buffer);
  const header = new Map<string, string>();
  for (
    let offset = 0;
    offset + CARD <= Math.min(bytes.length, MAX_HEADER_BYTES);
    offset += CARD
  ) {
    const slice = bytes.subarray(offset, offset + CARD);
    if (slice.some((b) => b < 32 || b > 126))
      throw new Error(
        "Invalid FITS header. Use an uncompressed primary FITS image.",
      );
    const card = String.fromCharCode(...slice);
    const keyword = card.slice(0, 8).trim();
    if (offset === 0 && keyword !== "SIMPLE")
      throw new Error("This file does not start with a FITS primary header.");
    if (keyword === "END" && card.slice(8).trim() === "") {
      if (header.get("SIMPLE") !== "T")
        throw new Error("A standard FITS primary image is required.");
      return { header, offset: Math.ceil((offset + CARD) / BLOCK) * BLOCK };
    }
    if (card.slice(8, 10) !== "= " || !keyword) continue;
    const raw = card.slice(10).trim();
    const quoted = raw.match(/^'((?:[^']|'')*)'/);
    const value = quoted
      ? quoted[1]!.replaceAll("''", "'").trim()
      : raw.split("/")[0]!.trim();
    if (
      header.has(keyword) &&
      /^(SIMPLE|BITPIX|NAXIS\d*|BSCALE|BZERO|BLANK)$/.test(keyword)
    )
      throw new Error("Duplicate FITS image metadata.");
    header.set(keyword, value);
  }
  throw new Error(
    "Incomplete or oversized FITS header. Check the END card and file size.",
  );
}

function numeric(header: Header, key: string, fallback?: number) {
  const value = header.get(key);
  if (value === undefined) return fallback;
  const result = fitsNumber.safeParse(value);
  return result.success ? result.data : NaN;
}

function scaleArcsec(unit: string | undefined) {
  switch (unit?.toLowerCase()) {
    case undefined:
    case "":
    case "deg":
      return 3600;
    case "arcsec":
      return 1;
    case "arcmin":
      return 60;
    case "rad":
      return (180 * 3600) / Math.PI;
    default:
      return NaN;
  }
}

// Celestial reference-plane scale per pixel axis, following the FITS WCS
// convention CD_i_j = CDELT_i * PC_i_j. Ignore projection distortion.
function celestialScale(header: Header) {
  const axes = [
    header.get("CTYPE1")?.slice(0, 4),
    header.get("CTYPE2")?.slice(0, 4),
  ]
    .sort()
    .join(",");
  if (!["DEC-,RA--", "GLAT,GLON", "ELAT,ELON"].includes(axes)) return null;
  const cd = ["CD1_1", "CD1_2", "CD2_1", "CD2_2"].some((key) =>
    header.has(key),
  );
  const pc = ["PC1_1", "PC1_2", "PC2_1", "PC2_2"].some((key) =>
    header.has(key),
  );
  if (cd && pc) return null;
  function entry(i: number, j: number) {
    const suffix = i + "_" + j;
    const increment = cd
      ? numeric(header, "CD" + suffix, 0)!
      : numeric(header, "CDELT" + i, NaN)! *
        numeric(header, "PC" + suffix, i === j ? 1 : 0)!;
    return scaleArcsec(header.get("CUNIT" + i)) * increment;
  }
  const a = entry(1, 1),
    b = entry(1, 2),
    c = entry(2, 1),
    d = entry(2, 2);
  const x = Math.hypot(a, c),
    y = Math.hypot(b, d);
  if (
    !Number.isFinite(x + y) ||
    Math.abs(a * d - b * c) < 1e-12 ||
    x > 3600 ||
    y > 3600
  )
    return null;
  return { x, y };
}

export function parseFits(buffer: ArrayBuffer) {
  const { header, offset } = readHeader(buffer);
  if (
    numeric(header, "NAXIS") !== 2 ||
    header.get("ZIMAGE") === "T" ||
    header.get("GROUPS") === "T"
  )
    throw new Error(
      "Choose an uncompressed 2D primary image. Cubes, tables and image extensions are unsupported.",
    );
  const parsed = headerSchema.safeParse({
    width: numeric(header, "NAXIS1"),
    height: numeric(header, "NAXIS2"),
    bitpix: numeric(header, "BITPIX"),
    bscale: numeric(header, "BSCALE", 1),
    bzero: numeric(header, "BZERO", 0),
    blank: numeric(header, "BLANK"),
  });
  if (!parsed.success)
    throw new Error(
      "Invalid dimensions, scaling or pixel format. Use BITPIX 8, 16, 32, −32 or −64.",
    );
  const { width, height, bitpix, bscale, bzero, blank } = parsed.data;
  const step = Math.abs(bitpix) / 8;
  const bytes = width * height * step;
  if (offset + bytes > buffer.byteLength)
    throw new Error("The image is shorter than its FITS header declares.");
  const view = new DataView(buffer, offset, bytes);
  const read = (index: number) => {
    const byte = index * step;
    const value =
      bitpix === 8
        ? view.getUint8(byte)
        : bitpix === 16
          ? view.getInt16(byte)
          : bitpix === 32
            ? view.getInt32(byte)
            : bitpix === -32
              ? view.getFloat32(byte)
              : view.getFloat64(byte);
    if (bitpix > 0 && value === blank) return NaN;
    const pixel = value * bscale + bzero;
    return Number.isFinite(pixel) && Math.abs(pixel) <= 1e100 ? pixel : NaN;
  };
  const exposure = numeric(header, "EXPTIME");
  return {
    width,
    height,
    bitpix,
    read,
    scale: celestialScale(header),
    object: header.get("OBJECT") || null,
    metadata: [
      "DATE-OBS",
      "TELESCOP",
      "INSTRUME",
      "FILTER",
      "IMAGETYP",
      "GAIN",
      "OFFSET",
      "CCD-TEMP",
      "XBINNING",
      "YBINNING",
      "BAYERPAT",
      "BSCALE",
      "BZERO",
      "CTYPE1",
      "CTYPE2",
    ].flatMap((key) => {
      const value = header.get(key);
      return value ? [{ key, value }] : [];
    }),
    exposure:
      exposure !== undefined && Number.isFinite(exposure) && exposure > 0
        ? exposure
        : null,
    unit: header.get("BUNIT")?.slice(0, 24) || "image units",
    mosaic: header.has("BAYERPAT") || header.has("COLORTYP"),
  };
}

type Image = ReturnType<typeof parseFits>;

function median(values: number[]) {
  const n = values.length;
  values.sort((a, b) => a - b);
  const midpoint = Math.floor(n / 2);
  return n % 2
    ? values[midpoint]!
    : (values[midpoint - 1]! + values[midpoint]!) / 2;
}

function skySample(image: Image) {
  const count = image.width * image.height;
  const size = Math.min(count, 65536);
  const values: number[] = [];
  for (let i = 0; i < size; i++) {
    // One deterministic position per stratum avoids repeatedly picking a
    // single column phase (or Bayer colour) on power-of-two frame sizes.
    const start = Math.floor((i * count) / size);
    const end = Math.floor(((i + 1) * count) / size);
    const fraction = ((i + 0.5) * 0.6180339887498949) % 1;
    const v = image.read(start + Math.floor(fraction * (end - start)));
    if (Number.isFinite(v)) values.push(v);
  }
  if (!values.length)
    throw new Error(
      "The sampled image contains no usable pixels. Check BLANK, scaling and non-finite data.",
    );
  const background = median(values);
  const noise =
    1.482602218505602 * median(values.map((v) => Math.abs(v - background)));
  return {
    background,
    noise,
    samples: values.length,
    white: values[Math.floor(0.999 * values.length)]!,
    maximum: values.at(-1)!,
  };
}

const RADIUS = 8;

// Measure the first half-height crossings on both cuts through a peak.
// Interpolation keeps fractional widths without assuming a model PSF.
function measurePeak(image: Image, index: number, peak: number, noise: number) {
  const { read, width } = image;
  const border: number[] = [];
  for (const edge of [-RADIUS, RADIUS]) {
    for (let k = 1 - RADIUS; k < RADIUS; k++) {
      border.push(
        read(index + edge * width + k),
        read(index + k * width + edge),
      );
    }
  }
  if (!border.every(Number.isFinite)) return null;
  const base = median(border);
  if (peak <= base + 6 * noise) return null;
  const half = (peak + base) / 2;
  const crossing = (stride: number) => {
    let previous = peak;
    for (let i = 1; i <= RADIUS; i++) {
      const next = read(index + i * stride);
      if (!Number.isFinite(next) || next >= peak) return NaN;
      if (next <= half) return i - 1 + (previous - half) / (previous - next);
      previous = next;
    }
    return NaN;
  };
  const x = crossing(1) + crossing(-1);
  const y = crossing(width) + crossing(-width);
  if (
    !Number.isFinite(x + y) ||
    Math.min(x, y) < 1.4 ||
    Math.max(x, y) > 12 ||
    Math.max(x / y, y / x) > 2.5
  )
    return null;
  return Math.sqrt(x * y);
}

function starWidths(image: Image, background: number, noise: number) {
  const { width, height, read } = image;
  const widths: number[] = [];
  let candidates = 0;
  // Scan up to 64 distributed 128-square tiles. Bounds remain fixed even
  // with very large images, strong gradients or high-frequency detector noise.
  const area = (size: number, part: number) => {
    const start = Math.floor((size * part) / 8);
    const end = Math.floor((size * (part + 1)) / 8);
    const inset = Math.max(0, Math.floor((end - start - 128) / 2));
    return [
      Math.max(RADIUS, start + inset),
      Math.min(end, size - RADIUS, start + inset + 128),
    ] as const;
  };
  const offsets = [
    -width - 1,
    -width,
    -width + 1,
    -1,
    1,
    width - 1,
    width,
    width + 1,
  ];
  outer: for (let by = 0; by < 8; by++) {
    const [firstY, lastY] = area(height, by);
    for (let bx = 0; bx < 8; bx++) {
      const [firstX, lastX] = area(width, bx);
      for (let y = firstY; y < lastY; y++) {
        for (let x = firstX; x < lastX; x++) {
          const index = y * width + x;
          const value = read(index);
          if (
            !(value > background + 6 * noise) ||
            !offsets.every((step) => read(index + step) < value)
          )
            continue;
          const fwhm = measurePeak(image, index, value, noise);
          if (fwhm !== null) widths.push(fwhm);
          if (++candidates >= 2000) break outer;
        }
      }
    }
  }
  return { count: widths.length, fwhm: widths.length ? median(widths) : null };
}

function preview(image: Image, sky: ReturnType<typeof skySample>) {
  const ratio = Math.max(1, image.width / 512, image.height / 384);
  const width = Math.max(1, Math.round(image.width / ratio)),
    height = Math.max(1, Math.round(image.height / ratio));
  const low = sky.background - 2 * sky.noise;
  const high = sky.white > low ? sky.white : sky.maximum;
  const scale = high > low ? high - low : 1;
  const pixels = new Uint8ClampedArray(width * height);
  // FITS conventional first pixel is lower left.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ix = Math.floor(((x + 0.5) * image.width) / width);
      const iy =
        image.height - 1 - Math.floor(((y + 0.5) * image.height) / height);
      const value = image.read(iy * image.width + ix);
      pixels[y * width + x] =
        (255 * Math.asinh((5 * (value - low)) / scale)) / Math.asinh(5);
    }
  }
  return { width, height, pixels };
}

export function analyseFits(buffer: ArrayBuffer) {
  const image = parseFits(buffer);
  const { width, height, bitpix, scale, exposure, object, unit, mosaic } =
    image;
  const sky = skySample(image);
  const stars = starWidths(image, sky.background, sky.noise);
  return {
    width,
    height,
    bitpix,
    scale,
    exposure,
    object,
    unit,
    mosaic,
    metadata: image.metadata,
    samples: sky.samples,
    background: sky.background,
    noise: sky.noise,
    stars,
    preview: preview(image, sky),
  };
}
