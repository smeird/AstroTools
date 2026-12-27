import { useState } from "react";
import type { Visibility, Window } from "@/lib/calculations/observing-plan";
import { horizonAt, totalSeconds } from "@/lib/calculations/observing-plan";
import { elapsed, type Plan } from "./model";
import styles from "./planner.module.css";

export function Metrics({ items }: { items: [string, string][] }) {
  return (
    <dl className={styles.metrics}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function nightClock(timeZone: string) {
  const short = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const long = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    weekday: "short",
    timeZoneName: "shortOffset",
  });
  return (time: number, detail = false) => (detail ? long : short).format(time);
}

export function NightChart({
  plan,
  points,
  darkness,
  visible,
  best,
}: {
  plan: Plan;
  points: Visibility[];
  darkness: Window[];
  visible: Window[];
  best: Visibility | undefined;
}) {
  const start = points[0]!.time;
  const end = points.at(-1)!.time;
  const x = (time: number) => (1000 * (time - start)) / (end - start);
  const y = (altitude: number) => 180 - altitude * 2;
  const line = (get: (p: Visibility) => number) =>
    points.map((p) => x(p.time) + "," + y(get(p))).join(" ");
  const limit = (p: Visibility) =>
    Math.max(plan.minimumAltitude, horizonAt(plan.site.horizon, p.azimuth));
  const [cursor, setCursor] = useState<number | null>(null);
  const selected = cursor !== null ? points[cursor] : undefined;
  const inspection = selected ?? best ?? points[Math.floor(points.length / 2)]!;
  const time = nightClock(plan.site.timeZone);
  const usable = visible.some(
    (w) => inspection.time >= w.start && inspection.time <= w.end,
  );
  return (
    <>
      <Metrics
        items={[
          ["Available to image", elapsed(totalSeconds(visible))],
          ["Astronomical darkness", elapsed(totalSeconds(darkness))],
          [
            "Highest usable altitude",
            best && visible.length ? best.altitude.toFixed(1) + "°" : "—",
          ],
          ["Best altitude at", best && visible.length ? time(best.time) : "—"],
        ]}
      />
      <div className={styles.key}>
        <span>Target</span>
        <span>Moon</span>
        <span>Altitude limit</span>
        <span>Usable</span>
        <span>Darkness</span>
      </div>
      <div className={styles.plot}>
        <div aria-hidden="true" className={styles.axis}>
          {[90, 60, 30, 0].map((n) => (
            <span key={n}>{n}°</span>
          ))}
        </div>
        <svg
          role="img"
          aria-label={
            "Target and Moon altitude for " +
            plan.target.name +
            " over " +
            plan.site.name +
            ". Usable intervals and point-by-point values follow."
          }
          viewBox="0 0 1000 180"
          preserveAspectRatio="none"
        >
          {darkness.map((w) => (
            <rect
              key={w.start}
              x={x(w.start)}
              width={x(w.end) - x(w.start)}
              height="180"
              fill="var(--accent)"
              opacity=".12"
            />
          ))}
          {visible.map((w) => (
            <g key={w.start}>
              <rect
                x={x(w.start)}
                width={x(w.end) - x(w.start)}
                height="180"
                fill="var(--signal)"
                opacity=".13"
              />
              <rect
                x={x(w.start)}
                width={x(w.end) - x(w.start)}
                y="176"
                height="4"
                fill="var(--signal)"
              />
            </g>
          ))}
          {[0, 60, 120, 180].map((n) => (
            <line
              key={n}
              x2="1000"
              y1={n}
              y2={n}
              stroke="var(--muted)"
              opacity=".35"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {[250, 500, 750].map((n) => (
            <line
              key={n}
              x1={n}
              x2={n}
              y2="180"
              stroke="var(--muted)"
              opacity=".4"
              strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <polyline
            points={line(limit)}
            fill="none"
            stroke="var(--muted)"
            strokeWidth="1.8"
            strokeDasharray="2 4"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={line((p) => p.moon)}
            fill="none"
            stroke="var(--diagram-trace)"
            strokeWidth="2"
            strokeDasharray="6 4"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={line((p) => p.altitude)}
            fill="none"
            stroke="var(--signal)"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1={x(inspection.time)}
            x2={x(inspection.time)}
            y2="180"
            stroke="var(--ink)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div aria-hidden="true" className={styles.ticks}>
          {[0, 1, 2, 3, 4].map((n) => (
            <span key={n}>{time(start + ((end - start) * n) / 4)}</span>
          ))}
        </div>
        <input
          aria-label="Inspect time on the night chart"
          type="range"
          min={0}
          max={points.length - 1}
          step={1}
          value={points.indexOf(inspection)}
          aria-valuetext={time(inspection.time, true)}
          onChange={(e) => setCursor(e.target.valueAsNumber)}
        />
      </div>
      <div className={styles.reading} aria-live="polite">
        <strong>{time(inspection.time, true)}</strong>
        <span>Target {inspection.altitude.toFixed(1)}°</span>
        <span>Azimuth {inspection.azimuth.toFixed(0)}°</span>
        <span>Sun {inspection.sun.toFixed(1)}°</span>
        <span>Moon {inspection.moon.toFixed(1)}°</span>
        <span>Separation {inspection.separation.toFixed(1)}°</span>
        <strong>{usable ? "Usable" : "Outside window"}</strong>
      </div>
      <div className={styles.intervals}>
        {visible.length ? (
          <>
            <b>Imaging windows</b>
            {visible.map((w) => (
              <span key={w.start}>
                {time(w.start, true)} – {time(w.end, true)}
              </span>
            ))}
          </>
        ) : (
          <strong>
            {darkness.length
              ? "No usable window. Try another target, lower the limits or change the date."
              : "No astronomical darkness. Try another date or site."}
          </strong>
        )}
      </div>
      <p>
        Local time in {plan.site.timeZone}. Only whole five-minute intervals
        with the Sun at or below −18° count. The Moon separation limit applies
        while the Moon is above the geometric horizon. Weather and meridian
        flips are excluded.
      </p>
    </>
  );
}
