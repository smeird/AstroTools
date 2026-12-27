"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { useRigs } from "@/features/equipment-workspace/components/use-rigs";
import { rigName } from "@/features/equipment-workspace/rig-library";
import { normaliseEquipmentPageSearchParams } from "@/features/equipment-workspace/schemas/equipment-state";
import styles from "@/features/equipment-workspace/components/rig-library.module.css";

const bookmark = z.string().trim().min(1).max(8192);
const fields = [
  ["t", "Telescope"],
  ["f", "Native focal length", "mm"],
  ["a", "Aperture", "mm"],
  ["m", "Optical modifiers"],
  ["c", "Camera"],
  ["b", "Binning", "×"],
  ["sw", "Sensor width", "mm"],
  ["sh", "Sensor height", "mm"],
  ["px", "Pixel pitch", "µm"],
  ["bo", "Bortle class"],
  ["sqm", "Sky quality", "mag/arcsec²"],
] as const;

function values(value: string) {
  const raw = bookmark.safeParse(value);
  if (!raw.success) return null;
  try {
    const url = new URL(raw.data, window.location.origin);
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.pathname !== "/equipment"
    )
      return null;
    const params = normaliseEquipmentPageSearchParams({
      ...Object.fromEntries(url.searchParams),
      m: url.searchParams.getAll("m"),
    });
    return fields.some(([key]) => params.get(key)) ? params : null;
  } catch {
    return null;
  }
}

function display(
  labels: ReadonlyMap<string, string>,
  params: URLSearchParams | null,
  key: string,
  unit?: string,
) {
  const value = params?.get(key);
  if (!value || !params) return "—";
  if (key === "m") {
    return params
      .getAll(key)
      .map((entry) => {
        const [, reference, type, factor] = entry.split(":");
        if (!reference || !type || !Number.isFinite(Number(factor))) return "—";
        return (
          (reference === "manual" ? type : reference).replaceAll("-", " ") +
          " " +
          factor +
          "×"
        );
      })
      .join(" · ");
  }
  if (key === "t" || key === "c") {
    if (value === "_manual" || params.get(key + "m") === "manual")
      return key === "t" ? "Custom telescope" : "Custom camera";
    return labels.get(key + value) || value.replaceAll("-", " ");
  }
  return unit ? value + " " + unit : value;
}

export function RigCompare() {
  const { rigs, active, message, ready } = useRigs();
  // A failed storage read still leaves comparison by pasted links available.
  const loading = !ready && !message;
  const emptyLabel = loading
    ? "Checking saved rigs…"
    : message
      ? "Rig library unavailable"
      : "No saved rigs yet";
  const [left, setLeft] = useState<string>();
  const [right, setRight] = useState<string>();
  const [differences, setDifferences] = useState(false);
  const labels = useMemo(() => {
    const names = new Map<string, string>();
    for (const item of rigs) {
      const p = new URLSearchParams(item.query);
      if (p.get("tm") === "preset") names.set("t" + p.get("t"), item.telescope);
      if (p.get("cm") === "preset") names.set("c" + p.get("c"), item.camera);
    }
    return names;
  }, [rigs]);
  const choices = useMemo(() => {
    const saved = rigs.map((item) => ({
      url: "/equipment?" + item.query,
      name: rigName(item),
    }));
    const current = saved.find((item) => item.url === "/equipment?" + active);
    if (!active) return saved;
    return [
      current ?? { url: "/equipment?" + active, name: "Current setup" },
      ...saved.filter((item) => item !== current),
    ];
  }, [active, rigs]);
  const first = left ?? choices[0]?.url ?? "";
  const second = right ?? choices[1]?.url ?? "";
  const a = useMemo(() => values(first), [first]);
  const b = useMemo(() => values(second), [second]);
  const rows = fields
    .map(([key, label, unit]) => ({
      key,
      label,
      first: display(labels, a, key, unit),
      second: display(labels, b, key, unit),
    }))
    .filter((row) => !differences || !a || !b || row.first !== row.second);
  return (
    <div className="rig-compare">
      <div className={"rig-compare-inputs " + styles.picker}>
        {(
          [
            ["First", first, setLeft, a],
            ["Second", second, setRight, b],
          ] as const
        ).map(([title, value, update, params]) => {
          const selected = choices.find((item) => item.url === value);
          return (
            <div key={title}>
              <label>
                {title} saved rig
                <select
                  disabled={!choices.length}
                  value={selected?.url ?? ""}
                  onChange={(event) => update(event.target.value)}
                >
                  <option value="">
                    {choices.length ? "Paste a link below" : emptyLabel}
                  </option>
                  {choices.map((item) => (
                    <option key={item.url} value={item.url}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {title} equipment bookmark
                <input
                  disabled={loading}
                  onChange={(e) => update(e.target.value)}
                  placeholder={
                    selected
                      ? "Paste a link to replace"
                      : "Paste an equipment URL"
                  }
                  value={selected ? "" : value}
                  maxLength={8192}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={!!value && !params}
                  aria-describedby={
                    value && !params ? title + "-error" : undefined
                  }
                />
              </label>
              {value && !params && (
                <span id={title + "-error"}>
                  Use the link from Copy equipment URL in My Equipment.
                </span>
              )}
            </div>
          );
        })}
      </div>
      <p className={"form-hint " + styles.privacy}>
        Comparison happens only in your browser. Pasted URLs are not uploaded or
        stored.
      </p>
      {message && <p role="status">{message}</p>}
      {!a && !b ? (
        !loading && (
          <div className={styles.actions}>
            <Link href="/equipment" prefetch={false}>
              Set up equipment →
            </Link>
            <span>Name your setup and save a rig to compare it here.</span>
          </div>
        )
      ) : (
        <>
          {a && b && (
            <label className={styles.filter}>
              <input
                type="checkbox"
                checked={differences}
                onChange={(e) => setDifferences(e.target.checked)}
              />
              Differences only
            </label>
          )}
          <div
            className={"rig-compare-table " + styles.comparison}
            role="region"
            aria-label="Rig comparison"
            tabIndex={0}
          >
            <table>
              <thead>
                <tr>
                  <th scope="col">Property</th>
                  <th scope="col">
                    {choices.find((item) => item.url === first)?.name ||
                      a?.get("n") ||
                      "First rig"}
                  </th>
                  <th scope="col">
                    {choices.find((item) => item.url === second)?.name ||
                      b?.get("n") ||
                      "Second rig"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key}>
                    <th scope="row">{row.label}</th>
                    <td>{row.first}</td>
                    <td>{row.second}</td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={3}>All displayed properties match.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
