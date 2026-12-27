import { describe, expect, it } from "vitest";
import {
  horizonAt,
  nightBounds,
  nightTrack,
  observingWindows,
  planCapture,
  scatteredMoonlight,
  skyBudget,
  type Visibility,
} from "./observing-plan";

const andromeda = { raDeg: 10.6847, decDeg: 41.269 };
const greenwich = {
  latitude: 51.4779,
  longitude: -0.0015,
  timeZone: "Europe/London",
};
const flat = Array<number>(8).fill(0);
const clear: Visibility = {
  time: 0,
  altitude: 45,
  azimuth: 0,
  sun: -20,
  moon: -10,
  separation: 90,
  illuminated: 0.5,
  phaseAngle: 90,
};

describe("date-specific visibility", () => {
  it("advances through civil DST changes, preserving noon boundaries", () => {
    const spring = nightBounds("2026-03-28", greenwich.timeZone);
    const autumn = nightBounds("2026-10-24", greenwich.timeZone);
    expect(spring.end - spring.start).toBe(23 * 3600000);
    expect(autumn.end - autumn.start).toBe(25 * 3600000);
    expect(nightBounds("2026-04-10", "Asia/Kathmandu").start).toBe(
      Date.parse("2026-04-10T06:15:00Z"),
    );
    expect(() => nightBounds("2026-04-31", "UTC")).toThrow();
  });
  it("matches the close Sun and Moon alignment during the Dallas 2024 eclipse", () => {
    const track = nightTrack(
      "2024-04-08",
      { latitude: 32.78, longitude: -96.8, timeZone: "America/Chicago" },
      andromeda,
    );
    const eclipse = track.find(
      (p) => p.time === Date.parse("2024-04-08T18:40:00Z"),
    )!;
    expect(eclipse.illuminated).toBeLessThan(0.001);
    expect(eclipse.sun).toBeGreaterThan(60);
    expect(Math.abs(eclipse.sun - eclipse.moon)).toBeLessThan(0.1);
  });
  it("tracks Andromeda near culmination from Greenwich and handles summer twilight", () => {
    const points = nightTrack("2026-12-27", greenwich, andromeda);
    const winter = observingWindows(points, flat, 30, 20);
    expect(winter.best!.altitude).toBeCloseTo(80, 0);
    expect(winter.best!.time).toBe(Date.parse("2026-12-27T18:20:00Z"));
    expect(winter.available).toBeGreaterThan(6 * 3600);
    expect(winter.available).toBeLessThan(7 * 3600);
    expect(
      observingWindows(
        nightTrack("2026-06-21", greenwich, andromeda),
        flat,
        0,
        0,
      ).darkness,
    ).toEqual([]);
  });
  it("wraps the measured skyline through north", () => {
    expect(horizonAt([40, 10, 0, 0, 0, 0, 0, 20], 337.5)).toBe(30);
    expect(horizonAt([40, 10, 0, 0, 0, 0, 0, 20], 22.5)).toBe(25);
    expect(horizonAt([40, 10, 0, 0, 0, 0, 0, 20], 360)).toBe(40);
  });
  it("rejects blocked, bright and close Moon intervals while ignoring a set Moon", () => {
    const sequence: Partial<Visibility>[] = [
      {},
      { separation: 0 },
      { moon: 30, separation: 10 },
      {},
      {},
      { sun: -17 },
      {},
      { altitude: 25 },
      {},
    ];
    const track = sequence.map((p, i) => ({
      ...clear,
      ...p,
      time: i * 300000,
    }));
    expect(observingWindows(track, flat, 30, 20).visible).toEqual([
      { start: 0, end: 300000 },
      { start: 900000, end: 1200000 },
    ]);
    expect(
      observingWindows(track, [50, 0, 0, 0, 0, 0, 0, 0], 0, 0).visible,
    ).toEqual([]);
  });
});

describe("sky noise budget and imaging queue", () => {
  it("reproduces the published specsim scattered-light example", () => {
    const brightness = scatteredMoonlight(
      { altitude: 70, moon: 20, phaseAngle: 45, separation: 50 },
      0.15,
    );
    const magnitude = (20.7233 - Math.log(brightness / 34.08)) / 0.92104;
    expect(magnitude).toBeCloseTo(19.855, 3);
  });
  it("conserves the reference sky when the Moon has set and adds linear brightness otherwise", () => {
    const dark = skyBudget(clear, 21.7, 0.15, 21.7);
    expect(dark.skyMagnitude).toBeCloseTo(21.7, 8);
    expect(dark.integrationFactor).toBe(1);
    const moon = skyBudget({ ...clear, moon: 55 }, 20, 0.15, 21.7);
    expect(moon.skyMagnitude).toBeLessThan(20);
    expect(moon.integrationFactor).toBeCloseTo(
      moon.siteFactor * moon.moonFactor,
      10,
    );
  });
  it("keeps complete frames in queue order and includes FITS record padding", () => {
    const result = planCapture(
      {
        width: 100,
        height: 100,
        bin: 2,
        overhead: 10,
        rows: [
          { filter: "L", seconds: 100, count: 3 },
          { filter: "R", seconds: 50, count: 4 },
        ],
      },
      [
        { start: 0, end: 215000 },
        { start: 300000, end: 650000 },
      ],
    );
    expect(result.frames).toBe(7);
    expect(result.integration).toBe(500);
    expect(result.requiredSeconds).toBe(570);
    expect(result.storageGiB * 2 ** 30).toBe(7 * 3 * 2880);
    expect(result.blocks).toEqual([
      { row: 0, start: 0, end: 110000, count: 1 },
      { row: 0, start: 300000, end: 520000, count: 2 },
      { row: 1, start: 520000, end: 640000, count: 2 },
    ]);
    expect(result.fittedSeconds).toBe(400);
    expect(result.fitted).toBe(5);
  });
});
