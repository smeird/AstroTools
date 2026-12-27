import type { Plan } from "./model";
import type { planCapture } from "@/lib/calculations/observing-plan";

function cell(value: string | number) {
  if (typeof value === "number") return String(value);
  const safe = /^[\s]*[=+\-@]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function csv(plan: Plan, capture: ReturnType<typeof planCapture>) {
  const heading = [
    "Plan",
    "Evening",
    "Time zone",
    "Site",
    "Target",
    "RA J2000 deg",
    "Dec J2000 deg",
    "Rig",
    "Binning",
    "Filter",
    "Exposure s",
    "Requested frames",
    "Scheduled frames",
    "Integration s",
    "Windows (UTC start / end, frames)",
  ];
  const rows = plan.queue.rows.map((row, i) => {
    const blocks = capture.blocks.filter((block) => block.row === i);
    return [
      plan.name,
      plan.date,
      plan.site.timeZone,
      plan.site.name,
      plan.target.name,
      plan.target.raDeg,
      plan.target.decDeg,
      plan.queue.rig,
      plan.queue.bin,
      row.filter,
      row.seconds,
      row.count,
      blocks.reduce((sum, b) => sum + b.count, 0),
      row.seconds * row.count,
      blocks
        .map(
          (block) =>
            new Date(block.start).toISOString() +
            " / " +
            new Date(block.end).toISOString() +
            " (" +
            block.count +
            ")",
        )
        .join(" | "),
    ];
  });
  return (
    [heading, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") +
    "\r\n"
  );
}

function xml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

// KStars Capture::SequenceQueue v2.6. Omit installation-specific camera
// format, directories, scripts, and automation. The queue is manually loaded
// in Ekos Capture and includes all requested light frames for each filter.
export function ekos({ queue, target }: Plan) {
  const name = target.name.replace(/[^\p{L}\p{N} _+-]/gu, "_");
  const rows = queue.rows.map((row) =>
    [
      "<Job>",
      "<Exposure>" + row.seconds + "</Exposure>",
      "<Encoding>FITS</Encoding>",
      "<Binning><X>" + queue.bin + "</X><Y>" + queue.bin + "</Y></Binning>",
      ...(row.filter === "None"
        ? []
        : ["<Filter>" + xml(row.filter) + "</Filter>"]),
      "<Type>Light</Type>",
      "<Count>" + row.count + "</Count>",
      "<Delay>0</Delay>",
      "<TargetName>" + xml(name) + "</TargetName>",
      "<PlaceholderFormat>/%t/%T/%t_%T_%F_%e</PlaceholderFormat>",
      "<PlaceholderSuffix>1</PlaceholderSuffix>",
      "</Job>",
    ].join("\n"),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<SequenceQueue version="2.6">',
    ...rows,
    "</SequenceQueue>",
  ].join("\n");
}

export function download(
  plan: Plan,
  capture: ReturnType<typeof planCapture>,
  format: "csv" | "esq",
) {
  const content = format === "csv" ? csv(plan, capture) : ekos(plan);
  const mime =
    format === "csv"
      ? "text/csv;charset=utf-8"
      : "application/xml;charset=utf-8";
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "astrotools-" + plan.date + "." + format;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
