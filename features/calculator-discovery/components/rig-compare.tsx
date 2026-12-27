"use client";
import { useMemo, useState } from "react";
import { useHydrated } from "@/components/design-system/use-hydrated";
import { useRigs } from "@/features/equipment-workspace/components/use-rigs";
import { rigName } from "@/features/equipment-workspace/rig-library";
import styles from "@/features/equipment-workspace/components/rig-library.module.css";
const fields = [
  ["n", "Rig name"],
  ["t", "Telescope"],
  ["f", "Focal length", "mm"],
  ["a", "Aperture", "mm"],
  ["c", "Camera"],
  ["b", "Binning", "×"],
  ["sw", "Sensor width", "mm"],
  ["sh", "Sensor height", "mm"],
  ["px", "Pixel pitch", "µm"],
  ["bo", "Bortle class"],
  ["sqm", "Sky quality", "mag/arcsec²"],
] as const;
function values(value: string) {
  try {
    return new URL(value, window.location.origin).searchParams;
  } catch {
    return new URLSearchParams();
  }
}
export function RigCompare() {
  const ready = useHydrated();
  const { rigs, message } = useRigs();
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const a = useMemo(() => values(left), [left]);
  const b = useMemo(() => values(right), [right]);
  return (
    <div className="rig-compare">
      {message && <p role="status">{message}</p>}
      {!!rigs.length && (
        <div className={styles.picker}>
          {(
            [
              ["First", left, setLeft],
              ["Second", right, setRight],
            ] as const
          ).map(([title, value, update]) => (
            <label key={title}>
              {title} saved rig
              <select
                value={value}
                onChange={(event) => update(event.target.value)}
              >
                <option value="">Choose a saved rig</option>
                {rigs.map((item) => (
                  <option key={item.query} value={"/equipment?" + item.query}>
                    {rigName(item)}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
      <div className="rig-compare-inputs">
        <label>
          First equipment bookmark
          <input
            disabled={!ready}
            onChange={(e) => setLeft(e.target.value)}
            placeholder="Paste an Astrotools equipment URL"
            value={left}
          />
        </label>
        <label>
          Second equipment bookmark
          <input
            disabled={!ready}
            onChange={(e) => setRight(e.target.value)}
            placeholder="Paste another equipment URL"
            value={right}
          />
        </label>
      </div>
      <div
        className="rig-compare-table"
        role="region"
        aria-label="Rig comparison"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th>Property</th>
              <th>{a.get("n") || "Rig A"}</th>
              <th>{b.get("n") || "Rig B"}</th>
            </tr>
          </thead>
          <tbody>
            {fields.slice(1).map(([key, label, unit]) => (
              <tr key={key}>
                <th>{label}</th>
                <td>
                  {a.get(key) || "—"}
                  {a.get(key) && unit ? ` ${unit}` : ""}
                </td>
                <td>
                  {b.get(key) || "—"}
                  {b.get(key) && unit ? ` ${unit}` : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="form-hint">
        Comparison happens only in your browser. Pasted URLs are not uploaded or
        stored.
      </p>
    </div>
  );
}
