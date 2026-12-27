import {
  AngleBetween,
  Body,
  Equator,
  EquatorFromVector,
  Horizon,
  Illumination,
  Observer,
  RotateVector,
  Rotation_EQJ_EQD,
  Spherical,
  VectorFromSphere,
} from "astronomy-engine";

const minute = 60_000;
const day = 24 * 60 * minute;
export const stepMs = 5 * minute;

export interface Site {
  latitude: number;
  longitude: number;
  timeZone: string;
  horizon: number[];
}

export interface SkyPosition {
  raDeg: number;
  decDeg: number;
}

export interface Visibility {
  time: number;
  altitude: number;
  azimuth: number;
  sun: number;
  moon: number;
  separation: number;
  phaseAngle: number;
  illuminated: number;
}

export interface Window {
  start: number;
  end: number;
}

// Noon on each local civil day avoids discontinuities at midnight. Resolve
// each boundary independently, so the elapsed duration can be 23 or 25 hours.
function localNoon(nominal: number, timeZone: string) {
  const clock = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  let candidate = nominal;
  for (let attempt = 0; attempt < 3; attempt++) {
    const parts = Object.fromEntries(
      clock
        .formatToParts(candidate)
        .map((part) => [part.type, Number(part.value)]),
    );
    const wall = Date.UTC(
      parts.year!,
      parts.month! - 1,
      parts.day!,
      parts.hour!,
      parts.minute!,
    );
    if (wall === nominal) return candidate;
    candidate += nominal - wall;
  }
  throw new RangeError(
    "This local date does not exist in the selected time zone.",
  );
}

export function nightBounds(date: string, timeZone: string) {
  const nominal = Date.parse(date + "T12:00:00Z");
  if (
    !Number.isFinite(nominal) ||
    new Date(nominal).toISOString().slice(0, 10) !== date
  )
    throw new RangeError("Choose a valid evening date.");
  return {
    start: localNoon(nominal, timeZone),
    end: localNoon(nominal + day, timeZone),
  };
}

export function nightTrack(
  date: string,
  site: Pick<Site, "latitude" | "longitude" | "timeZone">,
  target: SkyPosition,
) {
  const { start, end } = nightBounds(date, site.timeZone);
  const observer = new Observer(site.latitude, site.longitude, 0);
  const sky = new Spherical(target.decDeg, target.raDeg, 1);
  const points: Visibility[] = [];
  for (let time = start; time <= end; time += stepMs) {
    const at = new Date(time);
    // Catalogue coordinates are J2000. Horizon expects the true equator of date.
    const vector = RotateVector(
      Rotation_EQJ_EQD(at),
      VectorFromSphere(sky, at),
    );
    const star = EquatorFromVector(vector);
    const position = Horizon(at, observer, star.ra, star.dec);
    const sun = Equator(Body.Sun, at, observer, true, true);
    const moon = Equator(Body.Moon, at, observer, true, true);
    const light = Illumination(Body.Moon, at);
    points.push({
      time,
      altitude: position.altitude,
      azimuth: position.azimuth,
      sun: Horizon(at, observer, sun.ra, sun.dec).altitude,
      moon: Horizon(at, observer, moon.ra, moon.dec).altitude,
      separation: AngleBetween(vector, moon.vec),
      phaseAngle: light.phase_angle,
      illuminated: light.phase_fraction,
    });
  }
  return points;
}

// Eight measured skyline elevations, clockwise from north. Interpolate
// across north as well as between adjacent compass points.
export function horizonAt(horizon: readonly number[], azimuth: number) {
  if (horizon.length !== 8) throw new RangeError("Use eight bearings.");
  const index = (((azimuth % 360) + 360) % 360) / 45;
  const lower = Math.floor(index);
  const fraction = index - lower;
  return (
    horizon[lower]! * (1 - fraction) + horizon[(lower + 1) % 8]! * fraction
  );
}

function windows(points: Visibility[], accept: (point: Visibility) => boolean) {
  const spans: Window[] = [];
  let start: number | null = null;
  let previous = 0;
  for (const point of points) {
    if (accept(point)) {
      start ??= point.time;
    } else if (start !== null) {
      if (previous > start) spans.push({ start, end: previous });
      start = null;
    }
    previous = point.time;
  }
  if (start !== null && previous > start) spans.push({ start, end: previous });
  return spans;
}

export function totalSeconds(intervals: Window[]) {
  return intervals.reduce(
    (sum, { start, end }) => sum + (end - start) / 1000,
    0,
  );
}

export function observingWindows(
  points: Visibility[],
  horizon: readonly number[],
  minimumAltitude: number,
  minimumMoonSeparation: number,
) {
  const isDark = (sample: Visibility) => sample.sun <= -18;
  const darkness = windows(points, isDark);
  const visible = windows(
    points,
    (point) =>
      isDark(point) &&
      point.altitude >=
        Math.max(minimumAltitude, horizonAt(horizon, point.azimuth)) &&
      (point.moon <= 0 || point.separation >= minimumMoonSeparation),
  );
  const eligible = points.filter((point) =>
    visible.some((span) => point.time >= span.start && point.time <= span.end),
  );
  const best = (eligible.length ? eligible : points.filter(isDark)).reduce<
    Visibility | undefined
  >((high, p) => (!high || p.altitude > high.altitude ? p : high), undefined);
  return { darkness, visible, available: totalSeconds(visible), best };
}

// Krisciunas & Schaefer (1991), equations 3, 8, 9 and 21. The scattered
// component alone is in nanoLamberts. Garstang (1986), equation 19,
// converts between this linear scale and visual magnitude per arcsec².
export function scatteredMoonlight(
  point: Pick<Visibility, "moon" | "altitude" | "separation" | "phaseAngle">,
  extinction: number,
) {
  if (point.moon <= 0) return 0;
  const radians = Math.PI / 180;
  const airMass = (alt: number) =>
    1 / Math.sqrt(1 - 0.96 * Math.cos(alt * radians) ** 2);
  const through = (alt: number) => 10 ** (-0.4 * extinction * airMass(alt));
  const angle = point.phaseAngle;
  const magnitude = -12.73 + 0.026 * angle + 4e-9 * angle ** 4;
  const incident = 10 ** (-0.4 * (magnitude + 16.57));
  const scatter =
    10 ** 5.36 * (1.06 + Math.cos(point.separation * radians) ** 2) +
    10 ** (6.15 - point.separation / 40);
  return (
    incident * scatter * through(point.moon) * (1 - through(point.altitude))
  );
}

export function skyBudget(
  point: Visibility,
  siteSqm: number,
  extinction: number,
  referenceSqm: number,
) {
  const brightness = (sqm: number) => 34.08 * Math.exp(20.7233 - 0.92104 * sqm);
  const baseline = brightness(siteSqm);
  const reference = brightness(referenceSqm);
  const moonlight = scatteredMoonlight(point, extinction);
  const total = baseline + moonlight;
  return {
    skyMagnitude: (20.7233 - Math.log(total / 34.08)) / 0.92104,
    siteFactor: baseline / reference,
    moonFactor: total / baseline,
    integrationFactor: total / reference,
  };
}

export interface CaptureRow {
  filter: string;
  seconds: number;
  count: number;
}

export interface CapturePlan {
  rows: CaptureRow[];
  overhead: number;
  width: number;
  height: number;
  bin: number;
}

// Allocate complete frames, in queue order. No exposure straddles an
// obstruction. Charge one overhead per exposure, including the last frame.
export function planCapture(plan: CapturePlan, intervals: Window[]) {
  let windowIndex = 0;
  let cursor = intervals[0]?.start ?? 0;
  let integration = 0;
  let frames = 0;
  let fittedSeconds = 0;
  let fitted = 0;
  const blocks: { row: number; start: number; end: number; count: number }[] =
    [];
  for (const [row, job] of plan.rows.entries()) {
    integration += job.seconds * job.count;
    frames += job.count;
    let needed = job.count;
    const cost = (job.seconds + plan.overhead) * 1000;
    while (needed > 0 && windowIndex < intervals.length) {
      const span = intervals[windowIndex]!;
      cursor = Math.max(span.start, cursor);
      const count = Math.min(needed, Math.floor((span.end - cursor) / cost));
      if (count > 0) {
        const end = cursor + count * cost;
        blocks.push({ row, start: cursor, end, count });
        cursor = end;
        needed -= count;
        fitted += count;
        fittedSeconds += count * job.seconds;
      }
      if (needed > 0) windowIndex++;
    }
  }
  // FITS minimum 2880-byte header and 2880-byte block padding, 16-bit raw.
  const pixels =
    Math.floor(plan.width / plan.bin) * Math.floor(plan.height / plan.bin);
  const frameBytes = 2880 * (1 + Math.ceil((2 * pixels) / 2880));
  return {
    integration,
    frames,
    fitted,
    fittedSeconds,
    blocks,
    requiredSeconds: integration + plan.overhead * frames,
    storageGiB: (frames * frameBytes) / 2 ** 30,
  };
}
