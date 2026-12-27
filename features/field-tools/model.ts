import { z } from "zod";
import {
  parseSharedImagingTrain,
  SHARED_IMAGING_TRAIN_KEY,
  type SharedImagingTrain,
} from "@/features/shared-equipment/telescope-selection";
import {
  filterCoverage,
  filterSchema,
  mountPayload,
  payloadSchema,
  powerBudget,
  powerSchema,
} from "@/lib/calculations/field-tools";

export const tools = {
  "power-budget": {
    name: "Power & Battery",
    schema: powerSchema,
    title: "Battery and session",
    groupStart: "mountW",
    groupTitle: "Average device draw",
    resultTitle: "Energy budget",
    guidance:
      "Use the average draw at the equipment, including dew heater duty cycles and cooling. Enter zero for devices you leave at home.",
    fields: [
      ["voltageV", "Battery voltage", "V", 12],
      ["capacityAh", "Rated capacity", "Ah", 50],
      ["reservePct", "Capacity held back", "%", 20],
      ["efficiencyPct", "Conversion efficiency", "%", 90],
      ["sessionHours", "Session duration", "h", 6],
      ["mountW", "Mount", "W", 8],
      ["cameraW", "Camera and cooler", "W", 20],
      ["computerW", "Controller or laptop", "W", 12],
      ["heaterW", "Dew heaters", "W", 10],
      ["otherW", "Other equipment", "W", 4],
    ],
    note: "Estimate only. Cold, ageing and peak loads can reduce runtime. Use your battery maker’s specified discharge limits. This does not test electrical compatibility or maximum current.",
  },
  "mount-payload": {
    name: "Mount Payload",
    schema: payloadSchema,
    title: "Mount rating",
    groupStart: "telescopeKg",
    groupTitle: "Mounted equipment",
    resultTitle: "Payload balance",
    guidance:
      "Use your mount’s imaging rating and weigh each item as mounted. Include counterweights only if the manufacturer counts them.",
    fields: [
      ["ratingKg", "Rated imaging payload", "kg", 14],
      ["telescopeKg", "Telescope", "kg", 5.6],
      ["cameraKg", "Camera and filter wheel", "kg", 1.2],
      ["guideKg", "Guiding equipment", "kg", 0.6],
      ["ringsKg", "Rings and dovetail", "kg", 1],
      ["opticsKg", "Corrector and focuser", "kg", 0.55],
      ["otherKg", "Other accessories", "kg", 0.25],
    ],
    note: "Enter accessories once. A mass check cannot predict tracking accuracy. Check the manufacturer’s restrictions on balance, instrument length, torque and wind.",
  },
  "filter-compatibility": {
    name: "Filter Compatibility",
    schema: filterSchema,
    title: "Sensor and optics",
    groupStart: "distanceMm",
    groupTitle: "Filter dimensions",
    resultTitle: "Filter coverage",
    guidance:
      "Measure the clear opening inside the filter cell and the distance from the filter to the sensor. Use the focal ratio after reducers and Barlows.",
    fields: [
      ["widthMm", "Sensor width", "mm", 23.5],
      ["heightMm", "Sensor height", "mm", 15.7],
      ["focalRatio", "Effective focal ratio", "f/", 5],
      ["distanceMm", "Filter to sensor", "mm", 25],
      ["clearMm", "Clear aperture", "mm", 32],
    ],
    note: "This centred circular filter model assumes parallel chief rays. Real pupil positions, tilt, obstructions and fast optics affect illumination. Verify corners with flat frames.",
  },
} as const;

export type FieldTool = keyof typeof tools;
export type Draft = Record<string, string>;
export type Row = { label: string; value: string; unit: string };
export const fmt = (v: number, digits = 2) =>
  v !== 0 && Math.abs(v) < 10 ** -digits
    ? v.toExponential(2)
    : v.toLocaleString("en-GB", { maximumFractionDigits: digits });

export function stored(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function currentTrain() {
  const raw = stored(SHARED_IMAGING_TRAIN_KEY);
  return raw ? parseSharedImagingTrain(raw) : null;
}

function keyFor(kind: FieldTool, train: SharedImagingTrain | null) {
  const rig = train
    ? [
        train.rigName,
        train.telescopeLabel,
        train.cameraLabel,
        train.nativeFocalLengthMm,
        train.effectiveFocalLengthMm,
        train.apertureMm,
        train.sensorWidthMm,
        train.sensorHeightMm,
        train.pixelSizeUm,
      ]
    : null;
  return "astrotools.field." + kind + ".v1." + JSON.stringify(rig);
}

export function geometry(train: SharedImagingTrain) {
  return {
    widthMm: train.sensorWidthMm,
    heightMm: train.sensorHeightMm,
    focalRatio: String(
      Number(train.effectiveFocalLengthMm) / Number(train.apertureMm),
    ),
  };
}

export function example(
  kind: FieldTool,
  train: SharedImagingTrain | null,
): Draft {
  const values = Object.fromEntries(
    tools[kind].fields.map(([key, , , value]) => [key, String(value)]),
  );
  if (kind === "filter-compatibility" && train)
    Object.assign(values, geometry(train));
  return values;
}

export const measurement = z
  .string()
  .max(64)
  .regex(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/);
const draftSchema = z.record(z.string().max(40), measurement);

function numbers(draft: Draft) {
  const parsed = draftSchema.safeParse(draft);
  if (!parsed.success) return null;
  return Object.fromEntries(
    Object.entries(parsed.data).map(([key, value]) => [key, Number(value)]),
  );
}

export function restore(
  kind: FieldTool,
  train: SharedImagingTrain | null,
): Draft | null {
  try {
    const raw = stored(keyFor(kind, train));
    if (!raw || raw.length > 4096) return null;
    const draft = draftSchema.parse(JSON.parse(raw));
    if (kind === "filter-compatibility" && train)
      Object.assign(draft, geometry(train));
    return evaluate(kind, draft) ? draft : null;
  } catch {
    return null;
  }
}

export function save(
  kind: FieldTool,
  train: SharedImagingTrain | null,
  draft: Draft | null,
) {
  try {
    const key = keyFor(kind, train);
    if (draft === null) localStorage.removeItem(key);
    else if (evaluate(kind, draft))
      localStorage.setItem(key, JSON.stringify(draft));
    else return false;
    return true;
  } catch {
    return false;
  }
}

export function evaluate(kind: FieldTool, draft: Draft) {
  const raw = numbers(draft);
  const row = (label: string, value: number | null, unit: string): Row => ({
    label,
    value: value === null ? "—" : fmt(value),
    unit: value === null ? "" : unit,
  });
  switch (kind) {
    case "power-budget": {
      const result = powerSchema.safeParse(raw);
      if (!result.success) return null;
      const v = result.data;
      const p = powerBudget(v);
      return {
        message:
          p.runtimeHours === null
            ? "Enter a device load to estimate runtime."
            : p.marginWh === 0
              ? "This session uses all available energy after the reserve."
              : p.marginWh < 0
                ? "Battery capacity falls short of this session."
                : "Usable energy covers this session.",
        warning: p.runtimeHours === null || p.marginWh <= 0,
        demand: p.requiredWh,
        available: p.availableWh,
        unit: "Wh",
        rows: [
          row("Estimated runtime", p.runtimeHours, "h"),
          row("Average draw", p.drawW, "W"),
          row("Rated energy", p.ratedWh, "Wh"),
          row("Usable energy", p.availableWh, "Wh"),
          row("Required energy", p.requiredWh, "Wh"),
          row("Energy margin", p.marginWh, "Wh"),
          row("Minimum rated capacity", p.requiredAh, "Ah"),
        ],
      };
    }
    case "mount-payload": {
      const result = payloadSchema.safeParse(raw);
      if (!result.success) return null;
      const v = result.data;
      const p = mountPayload(v);
      return {
        message:
          p.remainingKg < 0
            ? "Over the entered rating. Reduce the load."
            : p.remainingKg === 0
              ? "At the rated limit with no mass to spare."
              : "Total mass is below the entered rating.",
        warning: p.remainingKg <= 0,
        demand: p.totalKg,
        available: v.ratingKg,
        unit: "kg",
        rows: [
          row("Mounted mass", p.totalKg, "kg"),
          row("Remaining capacity", p.remainingKg, "kg"),
          row("Rated payload", v.ratingKg, "kg"),
          row("Capacity used", p.usedPct, "%"),
        ],
      };
    }
    case "filter-compatibility": {
      const result = filterSchema.safeParse(raw);
      if (!result.success) return null;
      const v = result.data;
      const p = filterCoverage(v);
      return {
        message:
          p.marginMm < 0
            ? "Possible corner vignetting. Check for a larger clear opening or move the filter closer."
            : p.marginMm === 0
              ? "The opening just covers the modelled beam. There is no margin."
              : "The opening clears the modelled beam.",
        warning: p.marginMm <= 0,
        demand: p.requiredMm,
        available: v.clearMm,
        unit: "mm",
        rows: [
          row("Minimum clear diameter", p.requiredMm, "mm"),
          row("Diameter margin", p.marginMm, "mm"),
          row("Sensor diagonal", p.diagonalMm, "mm"),
          row("Cone growth", p.coneMm, "mm"),
          row("Maximum spacing", p.maxDistanceMm, "mm"),
        ],
      };
    }
  }
}

export function fieldReportSections(train: SharedImagingTrain) {
  const sections = (Object.keys(tools) as FieldTool[]).map((id) => {
    const { name } = tools[id];
    const saved = restore(id, train);
    const result = saved ? evaluate(id, saved) : null;
    return {
      id,
      title: name,
      calculator: name,
      href: "/calculators/" + id,
      model: "Planning estimate",
      rows: result
        ? [
            ...result.rows,
            { label: "Assessment", value: result.message, unit: "" },
          ]
        : [],
      missing: result
        ? undefined
        : "Save your measurements in " + name + " for this rig.",
    };
  });
  return [
    ...sections,
    {
      id: "fits-analyser",
      title: "FITS Analyser",
      calculator: "FITS Analyser",
      href: "/calculators/fits-analyser",
      model: "Local image measurements",
      rows: [],
      missing:
        "Open a FITS image to inspect it. Image data and measurements are never stored.",
    },
  ];
}
