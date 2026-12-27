"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useHydrated } from "@/components/design-system/use-hydrated";
import { CalculatorExplainer } from "@/components/design-system/calculator-explainer";
import { CalculatorWorkspace } from "@/components/design-system/calculator-workspace";
import layout from "@/components/design-system/calculator-workspace.module.css";
import { MathExpression } from "@/components/equations";
import {
  MAX_FITS_BYTES,
  analyseFits,
} from "@/lib/calculations/field-tools-fits";
import { fmt } from "./model";
import styles from "./tools.module.css";

type Result = ReturnType<typeof analyseFits>;

function Preview({ result }: { result: Result }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width, height, pixels } = result.preview;
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const image = context.createImageData(width, height);
    for (let i = 0; i < pixels.length; i++) {
      const value = pixels[i]!;
      image.data[4 * i] = value;
      image.data[4 * i + 1] = value;
      image.data[4 * i + 2] = value;
      image.data[4 * i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
  }, [width, height, pixels]);
  return (
    <figure className={styles.preview}>
      <canvas
        ref={canvas}
        width={width}
        height={height}
        role="img"
        aria-label={
          "Monochrome preview of " +
          (result.object || "the selected frame") +
          ", " +
          result.width +
          " by " +
          result.height +
          " pixels. Measurements follow."
        }
      />
      <figcaption>
        Contrast stretched for preview only. Pixel (1, 1) is at the lower left.
      </figcaption>
    </figure>
  );
}

function Measurements({ result: r }: { result: Result }) {
  const readings = [
    ["Median FWHM", r.stars.fwhm ? fmt(r.stars.fwhm) + " px" : "Unavailable"],
    ["Star candidates", String(r.stars.count)],
    ["Noise estimate", fmt(r.noise, 3) + " " + r.unit],
    ["Median level", fmt(r.background, 3) + " " + r.unit],
  ];
  const rows = [
    ["Object", r.object || "Unspecified"],
    ["Image size", r.width + " × " + r.height + " px"],
    ["BITPIX", String(r.bitpix)],
    [
      "Exposure",
      r.exposure === null ? "Unspecified" : fmt(r.exposure, 3) + " s",
    ],
    [
      "WCS scale (X × Y)",
      r.scale
        ? fmt(r.scale.x, 4) + " × " + fmt(r.scale.y, 4) + " ″/px"
        : "Unavailable",
    ],
    ["Sampled pixels", fmt(r.samples)],
  ];
  return (
    <>
      <dl className={layout.results}>
        {readings.map(([label, value]) => (
          <div className={layout.resultCard} key={label}>
            <dt>{label}</dt>
            <dd dir="auto">{value}</dd>
          </div>
        ))}
      </dl>
      <dl className={styles.list}>
        {rows.map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd dir="auto">{value}</dd>
          </div>
        ))}
      </dl>
      {r.metadata.length > 0 && (
        <details className={styles.methods}>
          <summary>Acquisition and scale headers</summary>
          <dl className={styles.list}>
            {r.metadata.map(({ key, value }) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {!r.scale && (
        <p className={styles.caption}>
          No usable celestial WCS. Use a plate-solved frame for angular scale,
          or estimate it from your{" "}
          <Link prefetch={false} href="/calculators/plate-solving-scale">
            rig geometry
          </Link>
          .
        </p>
      )}
      {r.stars.count < 5 && (
        <p className={styles.warning}>
          {r.stars.count
            ? "Few star candidates. Treat this width as provisional."
            : "No suitable peaks. Try an in-focus, unsaturated frame with isolated stars."}
        </p>
      )}
      {r.noise === 0 && (
        <p className={styles.warning}>
          The sampled deviations have a median of zero. Quantisation or a flat
          background can hide noise.
        </p>
      )}
      {r.mosaic && (
        <p className={styles.warning}>
          Colour metadata detected. This tool reads the raw pixel grid. A mosaic
          pattern can bias noise and star widths.
        </p>
      )}
      <p className={styles.caption}>
        Compare FWHM across frames of the same target and pixel scale. Smaller
        widths usually indicate tighter stars. Seeing, focus, saturation,
        guiding and sampling all affect this number.
      </p>
    </>
  );
}

export function FitsAnalyser() {
  const hydrated = useHydrated();
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const task = useRef(0);
  const reset = () => {
    task.current++;
    setFileName("");
    setBusy(false);
    setResult(null);
    setError("");
    if (fileInput.current) fileInput.current.value = "";
  };

  const inspect = async (file: File) => {
    const current = ++task.current;
    setFileName(file.name);
    setError("");
    setResult(null);
    setBusy(true);
    try {
      if (file.size > MAX_FITS_BYTES)
        throw new Error("Select a FITS file no larger than 128 MiB.");
      const bytes = await file.arrayBuffer();
      if (task.current !== current) return;
      setResult(analyseFits(bytes));
    } catch (error) {
      if (task.current === current)
        setError(
          error instanceof Error
            ? error.message
            : "Could not read the file. Select an uncompressed FITS image.",
        );
    } finally {
      if (task.current === current) setBusy(false);
    }
  };

  return (
    <main id="main-content" tabIndex={-1} className={layout.page}>
      <CalculatorExplainer
        slug="fits-analyser"
        guidance="The file stays on this device. No image, file name or analysis is uploaded or saved by Astrotools."
      />
      <CalculatorWorkspace ready={hydrated}>
        <section className={layout.panel} aria-labelledby="source">
          <header className={layout.panelHeader}>
            <p className="eyebrow">Inputs</p>
            <h2 id="source">Inspect a FITS frame</h2>
          </header>
          <div
            className={styles.drop}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const file = event.dataTransfer.files[0];
              if (file) {
                reset();
                void inspect(file);
              }
            }}
          >
            <label className={styles.picker} htmlFor="fits-frame">
              Choose or drop a FITS file
              <input
                ref={fileInput}
                id="fits-frame"
                type="file"
                accept=".fit,.fits,.fts"
                aria-describedby="fits-limit"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (file) void inspect(file);
                  else reset();
                }}
              />
            </label>
            {fileName && <bdi className={styles.fileName}>{fileName}</bdi>}
            <p id="fits-limit" className={styles.caption}>
              Up to 128 MiB. Use a 2D uncompressed primary image with BITPIX 8,
              16, 32, −32 or −64. Additional extensions are ignored.
            </p>
          </div>
          {error && (
            <p className={layout.invalid} role="alert">
              {error}
            </p>
          )}
          <div className={styles.actions}>
            <span role="status">
              {busy ? "Reading locally…" : result ? "Frame analysed" : ""}
            </span>
            {(error || busy || result) && (
              <button
                type="button"
                onClick={() => {
                  reset();
                  fileInput.current?.focus();
                }}
              >
                Clear frame
              </button>
            )}
          </div>
          {result && <Preview result={result} />}
        </section>
        <section
          className={layout.panel}
          id="calculator-results"
          tabIndex={-1}
          aria-labelledby="measurements"
          aria-busy={busy}
        >
          <header className={layout.panelHeader}>
            <p className="eyebrow">Results</p>
            <h2 id="measurements">
              {result
                ? "Frame measurements"
                : busy
                  ? "Reading frame…"
                  : error
                    ? "Check the file"
                    : "What to look for"}
            </h2>
          </header>
          {result ? (
            <Measurements result={result} />
          ) : error ? (
            <>
              <p className={styles.warning}>
                No measurements are available. Check the file warning under
                Inputs.
              </p>
              <a className={styles.link} href="#fits-frame">
                Choose another file ↑
              </a>
            </>
          ) : busy ? (
            <p className={styles.caption}>Analysing on this device…</p>
          ) : (
            <dl className={styles.guide}>
              <div>
                <dt>Image scale</dt>
                <dd>
                  Use celestial WCS metadata to check the angular width and
                  height of a pixel at the reference point.
                </dd>
              </div>
              <div>
                <dt>Background noise</dt>
                <dd>
                  Compare the spread of pixel values across frames with the same
                  exposure, gain and units.
                </dd>
              </div>
              <div>
                <dt>Star sharpness</dt>
                <dd>
                  Measure the full width at half maximum of isolated peaks in
                  pixels. Inspect the preview for trailing or bright, clipped
                  cores.
                </dd>
              </div>
            </dl>
          )}
        </section>
      </CalculatorWorkspace>
      <details className={styles.methods}>
        <summary>How the measurements work</summary>
        <p>
          Scale comes from the lengths of the celestial CD matrix columns, or
          the equivalent PC and CDELT terms. The linear estimate ignores
          distortion across the field.
        </p>
        <MathExpression label="Robust noise from the median absolute deviation">
          <mrow>
            <mi>σ</mi>
            <mo>≈</mo>
            <mn>1.4826</mn>
            <mo>×</mo>
            <mi>median</mi>
            <mo>(</mo>
            <mo>|</mo>
            <mi>x</mi>
            <mo>−</mo>
            <mi>median</mi>
            <mo>(</mo>
            <mi>x</mi>
            <mo>)</mo>
            <mo>|</mo>
            <mo>)</mo>
          </mrow>
        </MathExpression>
        <p>
          Up to 65,536 evenly distributed pixels estimate the median and
          background spread. Gradients and extended objects can inflate the
          estimate. It is not a measurement of camera read noise.
        </p>
        <p>
          We sample up to 64 tiles and examine up to 2,000 local peaks above six
          background deviations. We interpolate the first half-height crossings
          along each axis above a local background and report the median
          geometric mean width. Flat peaks, spikes, very elongated profiles and
          widths outside 1.4–12 px are excluded. Blends and saturation can still
          bias the result.
        </p>
      </details>
    </main>
  );
}
