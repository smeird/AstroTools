import { expect, it } from "vitest";
import { filterCoverage, mountPayload, powerBudget } from "./field-tools";

const battery = {
  voltageV: 12,
  capacityAh: 100,
  reservePct: 20,
  efficiencyPct: 90,
  sessionHours: 10,
  mountW: 10,
  cameraW: 20,
  computerW: 30,
  heaterW: 35,
  otherW: 5,
};
it("deducts the reserve and losses before comparing supply and demand", () => {
  expect(powerBudget(battery)).toMatchObject({
    drawW: 100,
    ratedWh: 1200,
    availableWh: 864,
    requiredWh: 1000,
    marginWh: -136,
    runtimeHours: 8.64,
  });
  expect(powerBudget(battery).requiredAh).toBeCloseTo(115.74074074);
  expect(
    powerBudget({
      ...battery,
      mountW: 0,
      cameraW: 0,
      computerW: 0,
      heaterW: 0,
      otherW: 0,
    }).runtimeHours,
  ).toBeNull();
  expect(() => powerBudget({ ...battery, efficiencyPct: 0 })).toThrow();
  expect(() => powerBudget({ ...battery, reservePct: 100 })).toThrow();
});

it("sums the full mounted mass without an arbitrary imaging derating", () => {
  const input = {
    ratingKg: 10,
    telescopeKg: 7,
    cameraKg: 1,
    guideKg: 1,
    ringsKg: 0.75,
    opticsKg: 0.25,
    otherKg: 0.5,
  };
  expect(mountPayload(input)).toEqual({
    totalKg: 10.5,
    remainingKg: -0.5,
    usedPct: 105,
  });
  expect(mountPayload({ ...input, otherKg: 0 }).usedPct).toBe(100);
  expect(() => mountPayload({ ...input, guideKg: -1 })).toThrow();
  expect(() => mountPayload({ ...input, ratingKg: 0 })).toThrow();
});

it("estimates corner clearance in a centred f/5 beam", () => {
  const input = {
    widthMm: 24,
    heightMm: 18,
    focalRatio: 5,
    distanceMm: 20,
    clearMm: 32,
  };
  expect(filterCoverage(input)).toEqual({
    diagonalMm: 30,
    coneMm: 4,
    requiredMm: 34,
    marginMm: -2,
    maxDistanceMm: 10,
  });
  expect(
    filterCoverage({ ...input, distanceMm: 0, clearMm: 29 }).maxDistanceMm,
  ).toBeNull();
  expect(filterCoverage({ ...input, distanceMm: 10 }).marginMm).toBe(0);
  expect(() => filterCoverage({ ...input, focalRatio: 0 })).toThrow();
});

it("treats machine-roundoff at a stated capacity as zero clearance", () => {
  expect(
    mountPayload({
      ratingKg: 0.3,
      telescopeKg: 0.1,
      cameraKg: 0.2,
      guideKg: 0,
      ringsKg: 0,
      opticsKg: 0,
      otherKg: 0,
    }).remainingKg,
  ).toBe(0);
});
