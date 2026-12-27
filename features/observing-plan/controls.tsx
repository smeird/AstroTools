import { useState } from "react";
import Link from "next/link";
import { UiIcon } from "@/components/design-system/ui-icon";
import {
  planCapture,
  skyBudget,
  type Visibility,
  type Window,
} from "@/lib/calculations/observing-plan";
import { download } from "./export";
import { elapsed, queueSchema, type Plan, type Queue } from "./model";
import { Metrics, nightClock } from "./night-chart";
import styles from "./planner.module.css";

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  whole = false,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  whole?: boolean;
}) {
  const invalid =
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (whole && !Number.isInteger(value));
  return (
    <label className={styles.field}>
      {label}
      <input
        type="number"
        step={whole ? 1 : "any"}
        min={min}
        max={max}
        required
        aria-invalid={invalid}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(e.target.valueAsNumber)}
      />
      {invalid && (
        <small className={styles.error}>
          {whole ? "Whole number" : "Number"} from {min} to {max}
        </small>
      )}
    </label>
  );
}

export function DeleteButton({
  label,
  remove,
}: {
  label: string;
  remove: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  return confirm ? (
    <>
      <button
        type="button"
        className={styles.error}
        onClick={() => {
          remove();
          setConfirm(false);
        }}
      >
        Confirm deletion
      </button>
      <button type="button" onClick={() => setConfirm(false)}>
        Cancel
      </button>
    </>
  ) : (
    <button
      type="button"
      aria-label={"Delete " + label}
      onClick={() => setConfirm(true)}
    >
      Delete
    </button>
  );
}

type Update = (values: Partial<Plan>) => void;

export function Brightness({
  plan,
  change,
  samples,
}: {
  plan: Plan;
  change: Update;
  samples: Visibility[];
}) {
  const [index, setIndex] = useState<number | null>(null);
  const selected = index === null ? undefined : samples[index];
  const point =
    selected ??
    samples.reduce<Visibility | undefined>(
      (best, sample) =>
        !best || sample.altitude > best.altitude ? sample : best,
      undefined,
    );
  const time = nightClock(plan.site.timeZone);
  const estimate = point
    ? skyBudget(point, plan.site.sqm, plan.extinction, plan.reference)
    : null;
  return (
    <section
      className={styles.panel}
      id="sky"
      tabIndex={-1}
      aria-labelledby="sky-heading"
    >
      <h2 id="sky-heading">
        <UiIcon name="moon" />
        Light pollution &amp; Moon
      </h2>
      <p>
        Estimate the exposure time needed for the same signal-to-noise ratio
        under different skies.
      </p>
      <div className={styles.fields}>
        <NumberField
          label="Reference sky (mag/arcsec²)"
          value={plan.reference}
          min={10}
          max={25}
          onChange={(reference) => change({ reference })}
        />
        <NumberField
          label="V extinction (mag/airmass)"
          value={plan.extinction}
          min={0.01}
          max={1}
          onChange={(extinction) => change({ extinction })}
        />
      </div>
      {point && estimate ? (
        <>
          <label className={styles.field}>
            Check moonlight at
            <select
              value={selected ? String(index) : ""}
              onChange={(e) =>
                setIndex(e.target.value === "" ? null : Number(e.target.value))
              }
            >
              <option value="">Highest usable altitude</option>
              {samples.map((sample, i) => (
                <option key={sample.time} value={i}>
                  {time(sample.time, true)}
                </option>
              ))}
            </select>
          </label>
          <p>
            <strong>{time(point.time, true)}</strong> ·{" "}
            {Math.round(point.illuminated * 100)}% illuminated ·{" "}
            {point.moon <= 0
              ? "Moon below horizon"
              : point.moon.toFixed(1) + "° high"}{" "}
            · {point.separation.toFixed(1)}° separation
          </p>
          <Metrics
            items={[
              ["Site vs reference", estimate.siteFactor.toFixed(2) + "×"],
              ["Moon vs moonless", estimate.moonFactor.toFixed(2) + "×"],
              [
                "Estimated sky",
                estimate.skyMagnitude.toFixed(2) + " mag/arcsec²",
              ],
              [
                "Integration vs reference",
                estimate.integrationFactor.toFixed(2) + "×",
              ],
            ]}
          />
          <p>
            One reference hour needs about{" "}
            <b>{elapsed(3600 * estimate.integrationFactor)}</b> at this time.
            This estimate does not change the queue.
          </p>
          {point.moon > 0 &&
            (point.separation < 10 ||
              point.moon < 10 ||
              point.altitude < 10) && (
              <p className={styles.error}>
                Low altitude or close Moon separation makes this estimate
                especially uncertain.
              </p>
            )}
        </>
      ) : (
        <p>
          Choose a usable imaging window with valid sky values for an estimate.
        </p>
      )}
      <details>
        <summary>How the estimate works</summary>
        <p>
          The Krisciunas–Schaefer model adds scattered moonlight to the site’s
          moonless sky in linear brightness units. A brightness ratio of 2×
          requires about twice the integration time when sky noise dominates.
        </p>
        <p>
          This assumes a broadband visual response, clear sky and similar target
          transmission. SQM is a proxy for visual brightness. Narrowband
          filters, haze and local light domes can change the result.
        </p>
      </details>
    </section>
  );
}

export function SessionQueue({
  plan,
  change,
  active,
  intervals,
  save,
  notice,
  existing,
}: {
  plan: Plan;
  change: Update;
  active: Pick<Queue, "rig" | "width" | "height" | "bin"> | null;
  intervals: Window[] | null;
  save: () => void;
  notice: string;
  existing: boolean;
}) {
  const q = plan.queue;
  function edit(patch: Partial<Queue>) {
    change({ queue: { ...q, ...patch } });
  }
  function rowChange(i: number, patch: Partial<Queue["rows"][number]>) {
    edit({ rows: q.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  }
  const validated = queueSchema.safeParse(q);
  const capture =
    validated.success && intervals
      ? planCapture(validated.data, intervals)
      : null;
  const time = nightClock(plan.site.timeZone);
  const named = {
    ...plan,
    queue: validated.success ? validated.data : q,
    name: plan.name.trim() || plan.target.name + " · " + plan.date,
  };
  const changed =
    active &&
    Object.entries(active).some(([k, v]) => q[k as keyof Queue] !== v);
  return (
    <>
      <section
        className={styles.panel}
        id="session"
        tabIndex={-1}
        aria-labelledby="session-heading"
      >
        <div className={styles.head}>
          <h2 id="session-heading">
            <UiIcon name="clock" />
            Session planner
          </h2>
          <div className={styles.actions}>
            {active && changed && (
              <button onClick={() => edit(active)}>Apply active rig</button>
            )}
            <Link href="/rigs" prefetch={false}>
              My Rigs
            </Link>
          </div>
        </div>
        <div className={styles.context}>
          <div>
            <strong>{plan.target.name}</strong>
            <p>
              {plan.date || "Choose an evening"} ·{" "}
              {plan.site.name || "Unsaved site"}
            </p>
          </div>
          <a href="#tonight">
            Edit visibility <UiIcon name="chevron" size={15} />
          </a>
        </div>
        <p>
          <strong>{q.rig}</strong> · Set native resolution and binning to
          estimate storage for 16-bit FITS frames.
        </p>
        <div className={styles.four}>
          <NumberField
            label="Width (px)"
            value={q.width}
            min={1}
            max={100000}
            whole
            onChange={(width) => edit({ width })}
          />
          <NumberField
            label="Height (px)"
            value={q.height}
            min={1}
            max={100000}
            whole
            onChange={(height) => edit({ height })}
          />
          <NumberField
            label="Binning"
            value={q.bin}
            min={1}
            max={16}
            whole
            onChange={(bin) => edit({ bin })}
          />
          <NumberField
            label="Overhead per frame (s)"
            value={q.overhead}
            min={0}
            max={3600}
            onChange={(overhead) => edit({ overhead })}
          />
        </div>
        <h3>Filter queue</h3>
        <div className={styles.jobs}>
          {q.rows.map((row, i) => (
            <div
              className={styles.job}
              key={i}
              role="group"
              aria-label={"Capture " + (i + 1)}
            >
              <label className={styles.field}>
                Filter {i + 1}
                <input
                  list="filter-options"
                  required
                  maxLength={36}
                  value={row.filter}
                  onChange={(e) => rowChange(i, { filter: e.target.value })}
                />
              </label>
              <NumberField
                label="Exposure (s)"
                value={row.seconds}
                min={0.001}
                max={86400}
                onChange={(seconds) => rowChange(i, { seconds })}
              />
              <NumberField
                label="Frames"
                value={row.count}
                min={1}
                max={100000}
                whole
                onChange={(count) => rowChange(i, { count })}
              />
              <b>
                {validated.success ? elapsed(row.seconds * row.count) : "—"}
              </b>
              <button
                aria-label={"Remove capture " + (i + 1)}
                disabled={q.rows.length === 1}
                onClick={() => edit({ rows: q.rows.filter((_, j) => i !== j) })}
              >
                <UiIcon name="close" />
              </button>
            </div>
          ))}
          <datalist id="filter-options">
            {["None", "L", "R", "G", "B", "Ha", "OIII", "SII"].map((filter) => (
              <option key={filter}>{filter}</option>
            ))}
          </datalist>
          <div className={styles.actions}>
            <button
              disabled={q.rows.length >= 12}
              onClick={() =>
                edit({
                  rows: [
                    ...q.rows,
                    {
                      ...q.rows.at(-1)!,
                      filter:
                        ["L", "R", "G", "B", "Ha", "OIII", "SII"].find(
                          (f) => !q.rows.some((r) => r.filter === f),
                        ) ?? "None",
                    },
                  ],
                })
              }
            >
              <UiIcon name="plus" size={16} />
              Add filter
            </button>
            <Link prefetch={false} href="/calculators/optimal-sub-exposure">
              Check exposure
            </Link>
          </div>
        </div>
        {!validated.success ? (
          <p className={styles.error}>
            Check the capture settings. Enter a filter name or None and avoid
            angle brackets, slashes and percent signs. Binning must fit both
            sensor dimensions.
          </p>
        ) : !capture ? (
          <p className={styles.error}>
            Check your date, site and sky settings to calculate a session.
          </p>
        ) : (
          <>
            <h3>Capture schedule</h3>
            <Metrics
              items={[
                ["Requested integration", elapsed(capture.integration)],
                ["With overhead", elapsed(capture.requiredSeconds)],
                ["Frames that fit", capture.fitted + " of " + capture.frames],
                ["Full queue storage", capture.storageGiB.toFixed(2) + " GiB"],
              ]}
            />
            <p
              role="status"
              className={
                capture.fitted < capture.frames ? styles.error : styles.good
              }
            >
              {capture.fitted < capture.frames
                ? "Only " +
                  elapsed(capture.fittedSeconds) +
                  " of integration fits the usable windows. Reduce the count or split across nights."
                : "All frames fit tonight’s usable windows."}
            </p>
            {capture.blocks.length > 0 && (
              <div className={styles.schedule}>
                {capture.blocks.map((block) => (
                  <div key={block.start}>
                    <time>
                      {time(block.start, true)} – {time(block.end, true)}
                    </time>
                    <strong>{validated.data.rows[block.row]!.filter}</strong>
                    <span>
                      {block.count} × {validated.data.rows[block.row]!.seconds}{" "}
                      s
                    </span>
                  </div>
                ))}
              </div>
            )}
            <p>
              The queue uses whole frames in order. Allow for downloads,
              dithering and focus in the overhead. Storage excludes calibration
              frames and extra headers.
            </p>
          </>
        )}
      </section>
      <section
        id="exports"
        className={styles.panel}
        tabIndex={-1}
        aria-labelledby="exports-heading"
      >
        <h2 id="exports-heading">
          <UiIcon name="report" />
          Save &amp; export
        </h2>
        {capture ? (
          <>
            <p>
              <strong>{plan.target.name}</strong> · {plan.date} ·{" "}
              {capture.frames} frames · {elapsed(capture.integration)} requested
            </p>
            <div className={styles.save}>
              <label className={styles.field}>
                Session name
                <input
                  maxLength={80}
                  placeholder={plan.target.name + " · " + plan.date}
                  value={plan.name}
                  onChange={(e) => change({ name: e.target.value })}
                />
              </label>
              <button className={styles.primary} onClick={save}>
                {existing ? "Update session" : "Save session"}
              </button>
            </div>
            {notice && <p role="status">{notice}</p>}
            <div className={styles.downloads}>
              <button onClick={() => download(named, capture, "csv")}>
                Download CSV
              </button>
              <button onClick={() => window.print()}>Print / save PDF</button>
              <button onClick={() => download(named, capture, "esq")}>
                Export Ekos (.esq)
              </button>
            </div>
            <p>
              Ekos exports the full requested light-frame queue. Check filter
              wheel names, output directory, camera settings and timing in
              KStars Capture before running. Use None for an unfiltered camera.
              The file does not schedule starts or slew the mount.
            </p>
          </>
        ) : (
          <div className={styles.context}>
            <p>Check the highlighted fields before exporting.</p>
            <a href={validated.success ? "#tonight" : "#session"}>
              {validated.success ? "Review visibility" : "Review exposures"}
              <UiIcon name="arrow" size={16} />
            </a>
          </div>
        )}
      </section>
    </>
  );
}
