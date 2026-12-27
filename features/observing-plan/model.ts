import { z } from "zod";
import type { SharedImagingTrain } from "@/features/shared-equipment/telescope-selection";

const decimal = (min: number, max: number) => z.number().min(min).max(max);
const integer = (min: number, max: number) => decimal(min, max).int();
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .regex(/^[^\p{Cc}]+$/u);

export const zones = ["UTC", ...Intl.supportedValuesOf("timeZone")];

export const siteSchema = z.object({
  name: text(60),
  latitude: decimal(-90, 90),
  longitude: decimal(-180, 180),
  timeZone: z.string().refine((zone) => zones.includes(zone)),
  horizon: z.array(decimal(0, 90)).length(8),
  sqm: decimal(10, 25),
});

const targetSchema = z.object({
  id: text(1500),
  name: text(180),
  raDeg: decimal(0, 360),
  decDeg: decimal(-90, 90),
  widthDeg: decimal(0, 360),
  heightDeg: decimal(0, 360),
  positionAngleDeg: decimal(-360, 360),
});

export const skySchema = z.object({
  site: siteSchema,
  target: targetSchema,
  date: z.iso
    .date()
    .refine((value) => value >= "2000-01-01" && value <= "2099-12-31"),
  minimumAltitude: decimal(0, 90),
  minimumSeparation: decimal(0, 180),
  extinction: decimal(0.01, 1),
  reference: decimal(10, 25),
});

export const trackSchema = skySchema
  .omit({ extinction: true, reference: true })
  .extend({
    site: siteSchema.omit({ name: true, sqm: true }),
  });

export const queueSchema = z
  .object({
    rig: text(150),
    width: integer(1, 100000),
    height: integer(1, 100000),
    bin: integer(1, 16),
    overhead: decimal(0, 3600),
    rows: z
      .array(
        z.object({
          filter: text(36).refine((value) => !/[<>/\\%]/.test(value)),
          seconds: decimal(0.001, 86400),
          count: integer(1, 100000),
        }),
      )
      .min(1)
      .max(12),
  })
  .refine((queue) => queue.bin <= Math.min(queue.width, queue.height));

export const planSchema = skySchema.extend({
  queue: queueSchema,
  name: text(80),
});
const records = z.object({
  sites: z.array(siteSchema).max(40),
  sessions: z.array(planSchema).max(40),
});

export type PlanningSite = z.infer<typeof siteSchema>;
export type Plan = z.infer<typeof planSchema>;
export type Queue = Plan["queue"];
export type Library = z.infer<typeof records>;
export const libraryKey = "astrotools.observing-library.v1";

export function parseLibrary(raw: string | null): Library {
  if (!raw) return { sites: [], sessions: [] };
  if (raw.length > 1_000_000) throw new RangeError("Invalid library data.");
  return records.parse(JSON.parse(raw));
}

export function cameraSetup(train: SharedImagingTrain | null) {
  const fallback = { rig: "Example camera", width: 6248, height: 4176, bin: 1 };
  if (!train) return fallback;
  const estimate = (dimension: string, resolution?: string) => {
    const measured = Number(resolution);
    return Number.isInteger(measured) && measured > 0
      ? measured
      : Math.round((1000 * Number(dimension)) / Number(train.pixelSizeUm));
  };
  const settings = {
    rig: (train.rigName || train.cameraLabel).slice(0, 150),
    width: estimate(train.sensorWidthMm, train.resolutionWidthPx),
    height: estimate(train.sensorHeightMm, train.resolutionHeightPx),
    bin: Number(train.binningFactor),
  };
  if (
    !queueSchema.safeParse({
      ...settings,
      overhead: 0,
      rows: [{ filter: "None", count: 1, seconds: 1 }],
    }).success
  )
    return fallback;
  return settings;
}

export function localToday(zone: string, now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: zone,
  }).format(now);
}

export function initialPlan(
  train: SharedImagingTrain | null,
  target: Plan["target"],
  site?: PlanningSite,
): Plan {
  const selected = site ?? {
    name: "Greenwich",
    latitude: 51.4779,
    longitude: -0.0015,
    timeZone: "Europe/London",
    horizon: Array<number>(8).fill(0),
    sqm: Number(train?.skyQualityMagArcsec2 || 20),
  };
  return {
    name: "",
    site: selected,
    target,
    date: localToday(selected.timeZone),
    minimumAltitude: 30,
    minimumSeparation: 20,
    extinction: 0.15,
    reference: 21.7,
    queue: {
      ...cameraSetup(train),
      overhead: 8,
      rows: [{ filter: "None", seconds: 120, count: 60 }],
    },
  };
}

export function elapsed(seconds: number) {
  const rounded = Math.round(seconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const rest = rounded % 60;
  if (seconds > 0 && seconds < 1) return "<1s";
  return (
    [hours && hours + "h", minutes && minutes + "m", rest && rest + "s"]
      .filter(Boolean)
      .join(" ") || "0m"
  );
}
