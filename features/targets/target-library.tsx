"use client";

import { startTransition, useEffect, useId, useRef, useState } from "react";
import { UiIcon } from "@/components/design-system/ui-icon";
import { calculateExactFieldOfView } from "@/lib/calculations";
import {
  calculateTargetFramingGeometry,
  positionAngleToDisplayRotationDegrees,
  bestFramingRotation,
} from "@/features/field-of-view/model/target-framing";
import {
  parseSharedImagingTrain,
  SHARED_IMAGING_TRAIN_KEY,
  type SharedImagingTrain,
} from "@/features/shared-equipment/telescope-selection";
import {
  customTarget,
  findTarget,
  planningUrl,
  readSavedTargets,
  savedTargetsKey,
  sourceLicence,
  targets,
  type SkyTarget,
} from "./catalogue";
import styles from "./target-library.module.css";

const categories = [...new Set(targets.map((t) => t.category))].sort();
const art: Record<string, string> = {
  "m31-andromeda-galaxy": "andromeda-galaxy",
  "m42-orion-nebula": "orion-nebula",
  "m45-pleiades": "pleiades",
  "ngc-2237-rosette-nebula": "rosette-nebula",
};

function degrees(amount: number) {
  return Number(amount.toPrecision(4)) + "°";
}

function viewGeometry(target: SkyTarget, train: SharedImagingTrain | null) {
  try {
    const fieldOfViewDeg = calculateExactFieldOfView({
      effectiveFocalLengthMm: Number(train?.effectiveFocalLengthMm ?? 600),
      sensorWidthMm: Number(train?.sensorWidthMm ?? 23.5),
      sensorHeightMm: Number(train?.sensorHeightMm ?? 15.7),
    });
    return calculateTargetFramingGeometry({
      fieldOfViewDeg,
      targetAngularWidthDeg: target.widthDeg,
      targetAngularHeightDeg: target.heightDeg,
      targetRotationDeg: positionAngleToDisplayRotationDegrees(
        target.positionAngleDeg,
      ),
      sensorOrientation: "landscape",
      frameRotationDeg: 0,
      displayZoom: 1,
    });
  } catch {
    return null;
  }
}

function Preview({
  target,
  train,
}: {
  target: SkyTarget;
  train: SharedImagingTrain | null;
}) {
  const grid = useId();
  const geometry = viewGeometry(target, train);
  if (!geometry)
    return (
      <p>
        Check your focal length and sensor dimensions in My Equipment to preview
        this target.
      </p>
    );
  const {
    target: footprint,
    sensorFrame,
    displayViewportDeg: viewport,
    centeredTargetFit,
  } = geometry;
  const scale = Math.min(400 / viewport.widthDeg, 238 / viewport.heightDeg);
  const best = bestFramingRotation(geometry);
  const image = art[target.id];
  const fit = centeredTargetFit.fits
    ? "Fits at 0°"
    : best.fit.fits
      ? "Fits at " + best.rotationDeg + "°"
      : "Mosaic recommended";
  const width = footprint.widthDeg * scale,
    height = footprint.heightDeg * scale;
  const w = sensorFrame.widthDeg * scale,
    h = sensorFrame.heightDeg * scale;
  return (
    <>
      <figure className={styles.preview}>
        <svg
          viewBox="-220 -134 440 268"
          role="img"
          aria-label={
            target.name +
            " inside a landscape frame at zero rotation. " +
            fit +
            ". North up and east left."
          }
        >
          <defs>
            <pattern id={grid} width="1" height="1" viewBox="0 0 440 268">
              {Array.from({ length: 154 }, (_, i) => (
                <circle
                  key={i}
                  cx={(797 * i + 41 * i * i) % 439}
                  cy={(i * i * 17 + i * 71) % 263}
                  r={i % 17 === 1 ? 1.2 : 0.64}
                  opacity={(i % 4) * 0.1 + 0.18}
                  fill="currentColor"
                />
              ))}
            </pattern>
          </defs>
          <rect
            x="-220"
            y="-134"
            width="440"
            height="268"
            fill={"url(#" + grid + ")"}
          />
          <g
            stroke="currentColor"
            strokeWidth="0.6"
            opacity=".14"
            strokeDasharray="3 4"
          >
            <path d="M-220 0H220M0 -134V134" />
            <circle r="84" fill="none" />
          </g>
          <g transform={"rotate(" + footprint.rotationDeg + ")"}>
            <rect
              x={-width / 2}
              y={-height / 2}
              width={width}
              height={height}
              fill="none"
              stroke="var(--signal)"
              strokeDasharray="3 3"
            />
            {image ? (
              <image
                x={-width / 2}
                y={-height / 2}
                width={width}
                height={height}
                preserveAspectRatio="none"
                href={"/targets/" + image + ".svg"}
              />
            ) : (
              <ellipse
                rx={width / 2}
                ry={height / 2}
                fill="var(--signal)"
                fillOpacity=".17"
                stroke="var(--signal)"
              />
            )}
          </g>
          <rect
            x={-w / 2}
            y={-h / 2}
            width={w}
            height={h}
            fill="var(--accent-soft)"
            stroke="var(--accent)"
            strokeWidth="1.8"
          />
          <path
            d="M-6 0H6M0 -6V6"
            fill="none"
            stroke="currentColor"
            opacity=".8"
          />
          <g fill="currentColor" fontSize="11">
            <path fill="none" stroke="currentColor" d="M-180 -107 V-90 H-198" />
            <text x="-184" y="-112">
              N
            </text>
            <text x="-210" y="-86">
              E
            </text>
          </g>
        </svg>
        <figcaption>
          <span>
            Sensor · {degrees(sensorFrame.widthDeg)} ×{" "}
            {degrees(sensorFrame.heightDeg)}
          </span>
          <span>
            Target · {degrees(target.widthDeg)} × {degrees(target.heightDeg)}
          </span>
        </figcaption>
      </figure>
      <div className={styles.verdict}>
        <strong>{fit}</strong>
        <span>
          {train ? train.rigName || train.telescopeLabel : "Example rig"} ·{" "}
          {train?.effectiveFocalLengthMm ?? 600} mm
        </span>
      </div>
    </>
  );
}

function CustomForm({ onSubmit }: { onSubmit: (target: SkyTarget) => void }) {
  const [error, setError] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const target = customTarget(
          Object.fromEntries(
            Array.from(form.entries(), ([key, value]) => [key, Number(value)]),
          ),
        );
        setError(!target);
        if (target) onSubmit(target);
      }}
      className={styles.custom}
    >
      <p>
        Enter J2000 coordinates in degrees. Measure the position angle of the
        width axis east from north.
      </p>
      {(
        [
          ["raDeg", "Right ascension", 0, 360],
          ["decDeg", "Declination", -90, 90],
          ["widthDeg", "Width", 0.001, 180],
          ["heightDeg", "Height", 0.001, 180],
          ["positionAngleDeg", "Position angle", 0, 180],
        ] as const
      ).map(([key, label, min, max]) => (
        <label key={key}>
          {label} (°)
          <input
            type="number"
            step="any"
            inputMode="decimal"
            required
            name={key}
            min={min}
            max={max}
            defaultValue={key === "positionAngleDeg" ? "90" : ""}
          />
        </label>
      ))}
      {error && (
        <p role="alert">
          Right ascension must be less than 360° and position angle less than
          180°.
        </p>
      )}
      <button type="submit" className={styles.primary}>
        Preview field
      </button>
    </form>
  );
}

const searchKey = (s: string) => s.toLowerCase().replace(/[\s'’.-]/g, "");

export function TargetLibrary() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [mode, setMode] = useState<"All" | "Saved" | "Custom">("All");
  const [saved, setSaved] = useState<string[]>([]);
  const [selection, setSelection] = useState<SkyTarget | null>(null);
  const [page, setPage] = useState(0);
  const [train, setTrain] = useState<SharedImagingTrain | null>(null);
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const preview = useRef<HTMLElement>(null);

  useEffect(() => {
    function restore() {
      let active: SharedImagingTrain | null = null;
      try {
        active = parseSharedImagingTrain(
          window.localStorage.getItem(SHARED_IMAGING_TRAIN_KEY) ?? "",
        );
      } catch {
        /* A blocked browser can still use the example. */
      }
      const records = readSavedTargets();
      startTransition(() => {
        setSaved(records);
        setTrain(active);
        setReady(true);
      });
    }
    restore();
    window.addEventListener("storage", restore);
    return () => window.removeEventListener("storage", restore);
  }, []);

  const library =
    mode === "Saved" ? saved.flatMap((id) => findTarget(id) ?? []) : targets;
  const key = searchKey(query);
  const matches = library.filter(
    (t) =>
      (!category || t.category === category) &&
      searchKey(t.search).includes(key),
  );
  if (key)
    matches.sort(
      (a, b) =>
        Number(searchKey(b.code) === key) - Number(searchKey(a.code) === key),
    );
  const pageSize = 6;
  const lastPage = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
  const currentPage = Math.min(page, lastPage);
  const visible = matches.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize,
  );
  const selected =
    mode === "Custom"
      ? selection?.category === "Custom"
        ? selection
        : undefined
      : (visible.find((t) => t.id === selection?.id) ?? visible[0]);
  const bookmarked = selected && saved.includes(selected.id);
  function choose(item: SkyTarget) {
    setSelection(item);
    setMessage("");
    if (window.matchMedia("(max-width: 900px)").matches)
      preview.current?.focus();
  }
  function toggle(target: SkyTarget) {
    const existing = readSavedTargets();
    const remove = existing.includes(target.id);
    if (!remove && existing.length >= 500) {
      setMessage("Remove a saved target before adding another.");
      return;
    }
    const next = remove
      ? existing.filter((id) => id !== target.id)
      : [target.id, ...existing];
    try {
      window.localStorage.setItem(savedTargetsKey, JSON.stringify(next));
      setSaved(next);
      setMessage(
        target.code +
          (remove ? " removed from saved targets." : " saved in this browser."),
      );
    } catch {
      setMessage(
        "Could not save this target. Check browser storage permissions.",
      );
    }
  }

  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <header>
        <h1>Target Catalogue</h1>
        <p>
          Find a deep-sky object, check its framing and choose what to image
          tonight.
        </p>
      </header>
      <div className={styles.layout}>
        <section aria-label="Find a target" className={styles.library}>
          <div className={styles.modes}>
            {(["All", "Saved", "Custom"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={mode === tab}
                onClick={() => {
                  setMode(tab);
                  setPage(0);
                  setMessage("");
                  setCategory("");
                  setQuery("");
                }}
              >
                {tab === "All"
                  ? "All targets"
                  : tab === "Saved"
                    ? "Saved (" + saved.length + ")"
                    : "Custom"}
              </button>
            ))}
          </div>
          {mode === "Custom" ? (
            <CustomForm onSubmit={choose} />
          ) : (
            <>
              <label>
                Search targets
                <input
                  type="search"
                  placeholder="M31, NGC 7000, Eagle…"
                  value={query}
                  onChange={(e) => {
                    setSelection(null);
                    setPage(0);
                    setQuery(e.target.value);
                    setMessage("");
                  }}
                />
              </label>
              <label>
                Object type
                <select
                  value={category}
                  onChange={(e) => {
                    setPage(0);
                    setSelection(null);
                    setCategory(e.target.value);
                    setMessage("");
                  }}
                >
                  <option value="">All types</option>
                  {categories.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                  {mode === "Saved" && <option>Custom</option>}
                </select>
              </label>
              <span className={styles.count} role="status">
                {matches.length} {matches.length === 1 ? "target" : "targets"}
              </span>
              <div className={styles.list}>
                {visible.map((t) => (
                  <button
                    type="button"
                    key={t.id}
                    aria-pressed={t.id === selected?.id}
                    onClick={() => choose(t)}
                  >
                    <span>
                      <strong>{t.name}</strong>
                      <small>
                        {t.category}
                        {t.constellation ? " · " + t.constellation : ""}
                      </small>
                    </span>
                    {saved.includes(t.id) ? (
                      <UiIcon name="star" size={16} filled />
                    ) : (
                      <UiIcon name="chevron" size={16} />
                    )}
                  </button>
                ))}
              </div>
              {lastPage > 0 && (
                <div className={styles.pages}>
                  <button
                    type="button"
                    disabled={!currentPage}
                    onClick={() => {
                      setPage(currentPage - 1);
                      setMessage("");
                    }}
                  >
                    Previous
                  </button>
                  <span aria-live="polite">
                    {currentPage + 1} / {lastPage + 1}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage === lastPage}
                    onClick={() => {
                      setPage(currentPage + 1);
                      setMessage("");
                    }}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
        <section
          tabIndex={-1}
          ref={preview}
          className={styles.details}
          aria-label="Target preview"
        >
          {selected ? (
            <>
              <div className={styles.heading}>
                <div>
                  <p>
                    {selected.category}{" "}
                    {selected.constellation && " · " + selected.constellation}
                  </p>
                  <h2>{selected.name}</h2>
                </div>
                <button
                  disabled={!ready}
                  type="button"
                  aria-label="Save target"
                  aria-pressed={!!bookmarked}
                  onClick={() => toggle(selected)}
                >
                  <UiIcon name="star" size={18} filled={!!bookmarked} />
                  {bookmarked ? "Saved" : "Save"}
                </button>
              </div>
              <Preview target={selected} train={train} />
              <dl>
                <div>
                  <dt>RA (J2000)</dt>
                  <dd>{selected.raDeg.toFixed(5)}°</dd>
                </div>
                <div>
                  <dt>Dec (J2000)</dt>
                  <dd>{selected.decDeg.toFixed(5)}°</dd>
                </div>
                <div>
                  <dt>Position angle</dt>
                  <dd>{selected.positionAngleDeg}°</dd>
                </div>
              </dl>
              <p>
                Landscape preview at 0°. {selected.note} Faint extensions can
                exceed this outline.
              </p>
              <div className={styles.actions}>
                <a
                  className={styles.primary}
                  href={"/calculators/field-of-view#target=" + selected.id}
                >
                  Frame target <UiIcon name="arrow" size={16} />
                </a>
                <a href={planningUrl(selected)}>Plan a session</a>
                <a href="/equipment">Change rig</a>
              </div>
              {selected.source && (
                <p className={styles.credit}>
                  <a href={selected.source}>OpenNGC data</a> adapted from Mattia
                  Verga and contributors ·{" "}
                  <a href={sourceLicence}>CC BY-SA 4.0</a>
                </p>
              )}
            </>
          ) : (
            <div className={styles.empty}>
              <UiIcon name="sparkle" size={36} />
              <h2>
                {mode === "Custom"
                  ? "Preview your own field"
                  : mode === "Saved" && !saved.length
                    ? "No saved targets yet"
                    : "No matches"}
              </h2>
              <p>
                {mode === "Custom"
                  ? "Enter the centre and size to see how it fits."
                  : mode === "Saved" && !saved.length
                    ? "Choose a target and select Save to keep it in this browser."
                    : "Try a different name, identifier or object type."}
              </p>
            </div>
          )}
          <p role="status" className={styles.message}>
            {message}
          </p>
        </section>
      </div>
    </main>
  );
}
