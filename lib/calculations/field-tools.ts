import { z } from "zod";

const draw = z.number().min(0).max(10000);
const mass = z.number().min(0).max(1000);

// Decimal measurements such as 0.1 kg + 0.2 kg can straddle a limit by a
// single floating-point step. Treat numerical roundoff as equality only.
function margin(limit: number, used: number) {
  const difference = limit - used;
  return Math.abs(difference) <= 8 * Number.EPSILON * Math.max(limit, used)
    ? 0
    : difference;
}

export const powerSchema = z.object({
  voltageV: z.number().min(1).max(100),
  capacityAh: z.number().min(0.01).max(10000),
  reservePct: z.number().min(0).max(99),
  efficiencyPct: z.number().min(1).max(100),
  sessionHours: z.number().min(0.01).max(168),
  mountW: draw,
  cameraW: draw,
  computerW: draw,
  heaterW: draw,
  otherW: draw,
});

export function powerBudget(input: z.input<typeof powerSchema>) {
  const v = powerSchema.parse(input);
  const drawW = v.mountW + v.cameraW + v.computerW + v.heaterW + v.otherW;
  const ratedWh = v.voltageV * v.capacityAh;
  const availableWh =
    ratedWh * ((100 - v.reservePct) / 100) * (v.efficiencyPct / 100);
  const requiredWh = drawW * v.sessionHours;
  return {
    drawW,
    ratedWh,
    availableWh,
    requiredWh,
    marginWh: margin(availableWh, requiredWh),
    runtimeHours: drawW > 0 ? availableWh / drawW : null,
    requiredAh: (requiredWh * v.capacityAh) / availableWh,
  };
}

export const payloadSchema = z.object({
  ratingKg: z.number().min(0.01).max(5000),
  telescopeKg: mass,
  cameraKg: mass,
  guideKg: mass,
  ringsKg: mass,
  opticsKg: mass,
  otherKg: mass,
});

export function mountPayload(input: z.input<typeof payloadSchema>) {
  const v = payloadSchema.parse(input);
  const totalKg =
    v.telescopeKg + v.cameraKg + v.guideKg + v.ringsKg + v.opticsKg + v.otherKg;
  return {
    totalKg,
    remainingKg: margin(v.ratingKg, totalKg),
    usedPct: (totalKg * 100) / v.ratingKg,
  };
}

export const filterSchema = z.object({
  widthMm: z.number().min(0.01).max(500),
  heightMm: z.number().min(0.01).max(500),
  focalRatio: z.number().min(0.1).max(1000),
  distanceMm: z.number().min(0).max(1000),
  clearMm: z.number().min(0.01).max(1000),
});

// First-order, image-space telecentric estimate. The cone grows on both
// sides by d / (2N) assuming parallel chief rays and a centred circular stop.
export function filterCoverage(input: z.input<typeof filterSchema>) {
  const v = filterSchema.parse(input);
  const diagonalMm = Math.hypot(v.widthMm, v.heightMm);
  const coneMm = v.distanceMm / v.focalRatio;
  const requiredMm = diagonalMm + coneMm;
  return {
    diagonalMm,
    coneMm,
    requiredMm,
    marginMm: margin(v.clearMm, requiredMm),
    maxDistanceMm:
      margin(v.clearMm, diagonalMm) < 0
        ? null
        : margin(v.clearMm, diagonalMm) * v.focalRatio,
  };
}
